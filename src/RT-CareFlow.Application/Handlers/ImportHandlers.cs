using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Validation and normalisation of incoming import data (shared by API and CSV import).</summary>
/// <example>
/// <code>
/// (List&lt;ImportPacientItem&gt; items, string? fileError) = ImportParsing.ParseCsv(csvText);
/// if (fileError is null)
/// {
///     ImportParsing.Parsed first = ImportParsing.Parse(items[0]);
///     string seriesName = ImportParsing.SerieName(first.CourseId);
/// }
/// </code>
/// </example>
public static class ImportParsing
{
    private const int PersonNameMaxLength = 100;
    private const int CourseIdMaxLength = 255;

    private static readonly string[] s_dateFormats = ["yyyy-MM-dd", "dd.MM.yyyy", "d.M.yyyy"];
    private static readonly string[] s_csvColumns = ["PatientId", "LastName", "FirstName", "CourseId", "CtSimDate"];

    /// <summary>One import record after normalisation, together with everything that is wrong with it.</summary>
    /// <param name="RodneCislo">The birth number without the slash and surrounding spaces.</param>
    /// <param name="LastName">The trimmed surname, shortened to the length the database accepts.</param>
    /// <param name="FirstName">The trimmed first name, shortened to the length the database accepts.</param>
    /// <param name="CourseId">The trimmed course identifier, shortened to the length the database accepts.</param>
    /// <param name="CtSimDatum">The date of the CT simulation, or <c>null</c> when it is missing or invalid.</param>
    /// <param name="Chyby">The validation errors in Czech; empty when the record is valid.</param>
    public record Parsed(string RodneCislo, string LastName, string FirstName, string CourseId, DateOnly? CtSimDatum, List<string> Chyby);

    /// <summary>
    /// Normalises one received record and collects its validation errors. An invalid record is still
    /// returned, so that it can be logged for the operator.
    /// </summary>
    /// <param name="item">The record as received.</param>
    /// <returns>The normalised values and the list of errors.</returns>
    public static Parsed Parse(ImportPacientItem item)
    {
        var errors = new List<string>();

        // The birth number may come with a slash (900101/1234); only the digits are stored.
        string birthNumber = (item.PatientId ?? "").Replace("/", "").Trim();
        if (!Regex.IsMatch(birthNumber, @"^[0-9]{10}$"))
        {
            errors.Add($"patientId musí mít 10 číslic (přijato: '{item.PatientId}')");
        }

        string lastName = (item.LastName ?? "").Trim();
        string firstName = (item.FirstName ?? "").Trim();
        string courseId = (item.CourseId ?? "").Trim();
        if (lastName.Length == 0)
        {
            errors.Add("lastName je povinné");
        }

        if (firstName.Length == 0)
        {
            errors.Add("firstName je povinné");
        }

        if (courseId.Length == 0)
        {
            errors.Add("courseId je povinné");
        }

        if (lastName.Length > PersonNameMaxLength)
        {
            errors.Add("lastName je delší než 100 znaků");
        }

        if (firstName.Length > PersonNameMaxLength)
        {
            errors.Add("firstName je delší než 100 znaků");
        }

        if (courseId.Length > CourseIdMaxLength)
        {
            errors.Add("courseId je delší než 255 znaků");
        }

        DateOnly? ctSimDate = null;
        if (!string.IsNullOrWhiteSpace(item.CtSimDate))
        {
            if (DateOnly.TryParseExact(item.CtSimDate.Trim(), s_dateFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly date))
            {
                ctSimDate = date;
            }
            else
            {
                errors.Add($"ctSimDate má neplatný formát (přijato: '{item.CtSimDate}', očekáváno RRRR-MM-DD nebo DD.MM.RRRR)");
            }
        }

        return new Parsed(
            birthNumber,
            Truncate(lastName, PersonNameMaxLength),
            Truncate(firstName, PersonNameMaxLength),
            Truncate(courseId, CourseIdMaxLength),
            ctSimDate,
            errors);
    }

    /// <summary>
    /// Tells whether an identifier sent by an external system names a course of a series (<c>C2.1</c>)
    /// rather than just the series (<c>C2</c>).
    /// </summary>
    /// <param name="courseId">The identifier sent by the external system.</param>
    /// <returns><c>true</c> when the identifier has a course part after the series name.</returns>
    public static bool NamesCourse(string courseId)
    {
        ArgumentNullException.ThrowIfNull(courseId);
        return !string.Equals(SerieName(courseId), courseId, StringComparison.Ordinal);
    }

    /// <summary>
    /// Derives the name of the series from a course identifier. External systems send the course
    /// (for example "C2.1" = course 1 of the series C2); the series name is the part before the first dot.
    /// Without a dot the whole identifier is used.
    /// </summary>
    /// <param name="courseId">The course identifier.</param>
    /// <returns>The name of the series the course belongs to.</returns>
    public static string SerieName(string courseId)
    {
        int dotIndex = courseId.IndexOf('.');
        return dotIndex > 0 ? courseId[..dotIndex] : courseId;
    }

    /// <summary>
    /// Parses a CSV batch file (header row + data rows, separated by ';' or ',').
    /// Header: PatientId;LastName;FirstName;CourseId;CtSimDate (any order, case-insensitive).
    /// Returns a file-level error when the file cannot be used at all; row-level problems are
    /// left to <see cref="Parse"/> so they get logged per record.
    /// </summary>
    /// <param name="text">The content of the file.</param>
    /// <returns>The records of the file, or an empty list and the Czech description of the file-level error.</returns>
    public static (List<ImportPacientItem> Polozky, string? Chyba) ParseCsv(string text)
    {
        List<string> lines = text.Replace("\r\n", "\n").Replace('\r', '\n')
            .Split('\n')
            .Select(line => line.Trim())
            .Where(line => line.Length > 0)
            .ToList();
        if (lines.Count == 0)
        {
            return ([], "Soubor je prázdný");
        }

        // A file saved as "UTF-8 with BOM" starts with the byte order mark, which is not part of the first column name.
        string header = lines[0].TrimStart('\uFEFF');
        char separator = header.Count(c => c == ';') >= header.Count(c => c == ',') ? ';' : ',';
        List<string> columns = SplitCsv(header, separator);

        var index = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (int i = 0; i < columns.Count; i++)
        {
            index.TryAdd(columns[i], i);
        }

        List<string> missing = s_csvColumns.Where(column => !index.ContainsKey(column)).ToList();
        if (missing.Count > 0)
        {
            return ([], $"V hlavičce chybí sloupce: {string.Join(", ", missing)} (očekáváno: {string.Join(separator, s_csvColumns)})");
        }

        if (lines.Count == 1)
        {
            return ([], "Soubor neobsahuje žádné záznamy (jen hlavičku)");
        }

        List<ImportPacientItem> items = lines.Skip(1).Select(line =>
        {
            List<string> values = SplitCsv(line, separator);
            string? Get(string column) => index[column] < values.Count ? values[index[column]] : null;
            return new ImportPacientItem(Get("PatientId"), Get("LastName"), Get("FirstName"), Get("CourseId"), Get("CtSimDate"));
        }).ToList();

        return (items, null);
    }

    private static string Truncate(string text, int maxLength) => text.Length <= maxLength ? text : text[..maxLength];

    /// <summary>Splits one CSV line; supports values in double quotes (with "" as an escaped quote).</summary>
    private static List<string> SplitCsv(string line, char separator)
    {
        var result = new List<string>();
        var value = new StringBuilder();
        bool inQuotes = false;
        for (int i = 0; i < line.Length; i++)
        {
            char character = line[i];
            if (inQuotes)
            {
                if (character == '"' && i + 1 < line.Length && line[i + 1] == '"')
                {
                    value.Append('"');
                    i++;
                }
                else if (character == '"')
                {
                    inQuotes = false;
                }
                else
                {
                    value.Append(character);
                }
            }
            else if (character == '"')
            {
                inQuotes = true;
            }
            else if (character == separator)
            {
                result.Add(value.ToString().Trim());
                value.Clear();
            }
            else
            {
                value.Append(character);
            }
        }

        result.Add(value.ToString().Trim());
        return result;
    }
}

/// <summary>Logs a batch that could not be read at all.</summary>
public class ZalogovatChybnouDavkuHandler : IRequestHandler<ZalogovatChybnouDavkuCommand, int>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="ZalogovatChybnouDavkuHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public ZalogovatChybnouDavkuHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Writes the failed batch to the import history.</summary>
    /// <param name="cmd">The identification of the batch and the reason of the failure.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The identifier of the history entry.</returns>
    public async Task<int> Handle(ZalogovatChybnouDavkuCommand cmd, CancellationToken ct)
    {
        var batch = new ImportDavka
        {
            Zdroj = cmd.Zdroj,
            Typ = cmd.Typ,
            DavkaID = cmd.DavkaId,
            HashSouboru = cmd.HashSouboru,
            PrijatoDatumCas = DateTime.UtcNow,
            Stav = ImportDavkaStav.Chyba,
            Chyba = cmd.Chyba,
        };
        _db.ImportDavky.Add(batch);
        await _db.SaveChangesAsync(ct);
        return batch.ImportDavkaID;
    }
}

/// <summary>Schedules a failed CSV file to be read again.</summary>
public class ZnovuNacistDavkuHandler : IRequestHandler<ZnovuNacistDavkuCommand, ImportDavkaDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="ZnovuNacistDavkuHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public ZnovuNacistDavkuHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Forgets the hash of the logged CSV file, so that the folder check reads the file again.
    /// A batch that did not come from a CSV file is returned unchanged.
    /// </summary>
    /// <param name="cmd">The command with the identifier of the batch.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The batch after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the batch does not exist.</exception>
    public async Task<ImportDavkaDto> Handle(ZnovuNacistDavkuCommand cmd, CancellationToken ct)
    {
        ImportDavka batch = await _db.ImportDavky.FirstOrDefaultAsync(x => x.ImportDavkaID == cmd.ImportDavkaId, ct)
            ?? throw new KeyNotFoundException($"Dávka {cmd.ImportDavkaId} neexistuje");

        // The folder watcher skips files whose hash matches a logged batch. Forgetting the hash
        // makes it read the (still present) file again on the next check. Rows already received
        // are not duplicated — receiving is idempotent.
        if (batch.Typ == ImportDavkaTyp.CSV && batch.HashSouboru is not null)
        {
            batch.HashSouboru = null;
            batch.SouborAkce = "Naplánováno opakované načtení — soubor bude načten při další kontrole složky";
            await _db.SaveChangesAsync(ct);
        }

        int pendingCount = await _db.ImportZaznamy.CountAsync(z => z.ImportDavkaID == batch.ImportDavkaID && z.Stav == ImportStav.Prijato, ct);
        return GetImportDavkyHandler.ToDto(batch, pendingCount);
    }
}

/// <summary>Reads the history of received batches.</summary>
public class GetImportDavkyHandler : IRequestHandler<GetImportDavkyQuery, PagedResult<ImportDavkaDto>>
{
    private const int MaxPageSize = 500;

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetImportDavkyHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetImportDavkyHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads one page of batches, newest first, with the number of rows still waiting in each.</summary>
    /// <param name="q">The page; an out-of-range page or page size is corrected.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The batches of the page and the number of all batches.</returns>
    public async Task<PagedResult<ImportDavkaDto>> Handle(GetImportDavkyQuery q, CancellationToken ct)
    {
        int page = Math.Max(1, q.Page);
        int pageSize = Math.Clamp(q.PageSize, 1, MaxPageSize);
        IQueryable<ImportDavka> query = _db.ImportDavky.AsNoTracking();
        int total = await query.CountAsync(ct);
        List<ImportDavka> batches = await query
            .OrderByDescending(d => d.PrijatoDatumCas)
            .ThenByDescending(d => d.ImportDavkaID)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        List<int> batchIds = batches.Select(d => d.ImportDavkaID).ToList();
        Dictionary<int, int> pendingByBatch = await _db.ImportZaznamy.AsNoTracking()
            .Where(z => z.ImportDavkaID != null && batchIds.Contains(z.ImportDavkaID.Value) && z.Stav == ImportStav.Prijato)
            .GroupBy(z => z.ImportDavkaID!.Value)
            .Select(g => new { Id = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count, ct);

        return new PagedResult<ImportDavkaDto>(
            batches.Select(d => ToDto(d, pendingByBatch.GetValueOrDefault(d.ImportDavkaID))).ToList(), total, page, pageSize);
    }

    internal static ImportDavkaDto ToDto(ImportDavka batch, int pendingCount) => new(
        batch.ImportDavkaID, batch.Zdroj, batch.Typ, batch.DavkaID, batch.PrijatoDatumCas, batch.Stav,
        batch.PocetZaznamu, batch.PocetNovych, batch.PocetAktualizovanych, batch.PocetIgnorovanych, batch.PocetChyb,
        batch.Chyba, batch.SouborAkce, pendingCount);
}

/// <summary>
/// Receives a batch of records from an external system into the import inbox.
/// Nothing is created from them until an operator confirms the rows.
/// </summary>
public class PrijmoutImportHandler : IRequestHandler<PrijmoutImportCommand, ImportPrijemDto>
{
    private const int BirthNumberColumnLength = 20;

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="PrijmoutImportHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public PrijmoutImportHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Logs the batch and stores every record as an import row. Receiving is idempotent: a record that is
    /// already waiting is refreshed, a record that was already processed is ignored, and an invalid record
    /// is stored in the error state so that the operator can see it.
    /// </summary>
    /// <param name="cmd">The batch and its records.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The receipt with the counters and the outcome of every record.</returns>
    public async Task<ImportPrijemDto> Handle(PrijmoutImportCommand cmd, CancellationToken ct)
    {
        var results = new List<ImportPrijemVysledekDto>();
        int received = 0, updated = 0, ignored = 0, invalid = 0;
        DateTime now = DateTime.UtcNow;

        // Batch log row first, so every received record can point to the batch it came in.
        var batch = new ImportDavka
        {
            Zdroj = cmd.Zdroj,
            Typ = cmd.Typ,
            DavkaID = cmd.DavkaId,
            HashSouboru = cmd.HashSouboru,
            PrijatoDatumCas = now,
            Stav = ImportDavkaStav.Prijato,
            PocetZaznamu = cmd.Polozky.Count,
        };
        _db.ImportDavky.Add(batch);
        await _db.SaveChangesAsync(ct);

        foreach (ImportPacientItem item in cmd.Polozky)
        {
            ImportParsing.Parsed parsed = ImportParsing.Parse(item);
            string payload = JsonSerializer.Serialize(item);

            if (parsed.Chyby.Count > 0)
            {
                // Invalid data is still logged so the operator can see what arrived and why it failed.
                var errorRow = new ImportZaznam
                {
                    Zdroj = cmd.Zdroj,
                    DavkaID = cmd.DavkaId,
                    ImportDavkaID = batch.ImportDavkaID,
                    RodneCislo = Truncate(parsed.RodneCislo, BirthNumberColumnLength),
                    LastName = parsed.LastName,
                    FirstName = parsed.FirstName,
                    CourseId = parsed.CourseId,
                    CtSimDatum = parsed.CtSimDatum,
                    Stav = ImportStav.Chyba,
                    Vysledek = string.Join("; ", parsed.Chyby),
                    PrijatoDatumCas = now,
                    Payload = payload,
                };
                _db.ImportZaznamy.Add(errorRow);
                await _db.SaveChangesAsync(ct);
                results.Add(new(errorRow.ImportZaznamID, item.PatientId, item.CourseId, ImportPrijemVysledek.Chyba, errorRow.Vysledek));
                invalid++;
                continue;
            }

            // Idempotency: the same patient + course must not pile up as multiple pending rows.
            ImportZaznam? existing = await _db.ImportZaznamy
                .Where(z => z.RodneCislo == parsed.RodneCislo && z.CourseId == parsed.CourseId
                         && (z.Stav == ImportStav.Prijato || z.Stav == ImportStav.Zpracovano || z.Stav == ImportStav.Duplicita))
                .OrderByDescending(z => z.ImportZaznamID)
                .FirstOrDefaultAsync(ct);

            if (existing is { Stav: ImportStav.Prijato })
            {
                // Still waiting for confirmation — refresh with the latest data (e.g. rescheduled CT sim).
                existing.LastName = parsed.LastName;
                existing.FirstName = parsed.FirstName;
                existing.CtSimDatum = parsed.CtSimDatum;
                existing.Zdroj = cmd.Zdroj;
                existing.DavkaID = cmd.DavkaId;
                existing.ImportDavkaID = batch.ImportDavkaID;
                existing.PrijatoDatumCas = now;
                existing.Payload = payload;
                await _db.SaveChangesAsync(ct);
                results.Add(new(
                    existing.ImportZaznamID,
                    parsed.RodneCislo,
                    parsed.CourseId,
                    ImportPrijemVysledek.Aktualizovano,
                    "Záznam již čekal na zpracování — údaje byly aktualizovány"));
                updated++;
                continue;
            }

            if (existing is not null)
            {
                results.Add(new(
                    existing.ImportZaznamID,
                    parsed.RodneCislo,
                    parsed.CourseId,
                    ImportPrijemVysledek.Ignorovano,
                    $"Záznam již byl zpracován ({existing.Stav}) — nový záznam nebyl vytvořen"));
                ignored++;
                continue;
            }

            var row = new ImportZaznam
            {
                Zdroj = cmd.Zdroj,
                DavkaID = cmd.DavkaId,
                ImportDavkaID = batch.ImportDavkaID,
                RodneCislo = parsed.RodneCislo,
                LastName = parsed.LastName,
                FirstName = parsed.FirstName,
                CourseId = parsed.CourseId,
                CtSimDatum = parsed.CtSimDatum,
                Stav = ImportStav.Prijato,
                PrijatoDatumCas = now,
                Payload = payload,
            };
            _db.ImportZaznamy.Add(row);
            await _db.SaveChangesAsync(ct);
            results.Add(new(row.ImportZaznamID, parsed.RodneCislo, parsed.CourseId, ImportPrijemVysledek.Prijato, "Čeká na potvrzení obsluhou"));
            received++;
        }

        batch.PocetNovych = received;
        batch.PocetAktualizovanych = updated;
        batch.PocetIgnorovanych = ignored;
        batch.PocetChyb = invalid;
        if (invalid > 0)
        {
            batch.Stav = invalid == cmd.Polozky.Count ? ImportDavkaStav.Chyba : ImportDavkaStav.CastecneChyba;
            batch.Chyba = $"{invalid} z {cmd.Polozky.Count} záznamů obsahuje chybu — viz záznamy ve stavu Chyba";
        }

        await _db.SaveChangesAsync(ct);

        return new ImportPrijemDto(batch.ImportDavkaID, cmd.Zdroj, cmd.DavkaId, received, updated, ignored, invalid, results);
    }

    private static string Truncate(string text, int maxLength) => text.Length <= maxLength ? text : text[..maxLength];
}

/// <summary>
/// Processes the import rows confirmed by the operator: creates the patients and series they describe.
/// </summary>
public class ZpracovatImportHandler : IRequestHandler<ZpracovatImportCommand, IReadOnlyList<ImportZpracovaniVysledekDto>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    /// <summary>Initializes a new instance of the <see cref="ZpracovatImportHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="currentUser">The operator who confirmed the rows.</param>
    public ZpracovatImportHandler(IAppDbContext db, ICurrentUserService currentUser)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(currentUser);

        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>
    /// Processes the rows one by one. Only rows that are waiting or that failed before are processed;
    /// a failure of one row does not stop the others.
    /// </summary>
    /// <param name="cmd">The identifiers of the confirmed rows.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The outcome of every requested row, including the ones that were not found or not processed.</returns>
    public async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> Handle(ZpracovatImportCommand cmd, CancellationToken ct)
    {
        var results = new List<ImportZpracovaniVysledekDto>();

        foreach (int id in cmd.Ids.Distinct())
        {
            ImportZaznam? row = await _db.ImportZaznamy.FirstOrDefaultAsync(x => x.ImportZaznamID == id, ct);
            if (row is null)
            {
                results.Add(new(id, ImportZpracovaniStav.NotFound, "Záznam neexistuje", null, null));
                continue;
            }

            // Only pending rows and failed rows (retry) can be processed.
            if (row.Stav is not (ImportStav.Prijato or ImportStav.Chyba))
            {
                results.Add(new(
                    id,
                    ImportMapper.ToZpracovaniStav(row.Stav),
                    $"Záznam je již ve stavu {row.Stav} — nezpracováno znovu",
                    row.PacientID,
                    row.SerieID));
                continue;
            }

            await ProcessAsync(row, ct);
            results.Add(new(row.ImportZaznamID, ImportMapper.ToZpracovaniStav(row.Stav), row.Vysledek, row.PacientID, row.SerieID));
        }

        return results;
    }

    private async Task ProcessAsync(ImportZaznam row, CancellationToken ct)
    {
        row.ZpracovanoDatumCas = DateTime.UtcNow;
        row.ZpracovalKym = _currentUser.UserName;

        ImportParsing.Parsed parsed = ImportParsing.Parse(ReadReceivedItem(row));
        if (parsed.Chyby.Count > 0)
        {
            row.Stav = ImportStav.Chyba;
            row.Vysledek = string.Join("; ", parsed.Chyby);
            await _db.SaveChangesAsync(ct);
            return;
        }

        Pacient? newPatient = null;
        Serie? newSeries = null;
        Kurz? newCourse = null;
        string seriesName = ImportParsing.SerieName(parsed.CourseId);
        try
        {
            Pacient? patient = await _db.Pacienti.FirstOrDefaultAsync(x => x.RodneCislo == parsed.RodneCislo, ct);
            string message;
            string warning = "";

            if (patient is null)
            {
                // Rule 1: the patient does not exist → create the patient and the series.
                newPatient = new Pacient { RodneCislo = parsed.RodneCislo, LastName = parsed.LastName, FirstName = parsed.FirstName };
                _db.Pacienti.Add(newPatient);
                patient = newPatient;
                message = "Založen nový pacient a série";
            }
            else
            {
                if (!string.Equals(patient.LastName, parsed.LastName, StringComparison.OrdinalIgnoreCase)
                    || !string.Equals(patient.FirstName, parsed.FirstName, StringComparison.OrdinalIgnoreCase))
                {
                    warning = $" Pozor: jméno v aplikaci je {patient.FullName}, v importu {parsed.LastName} {parsed.FirstName}.";
                }

                // Rule 3: the series already exists → never create a duplicate, tell the operator.
                Serie? existingSeries = await _db.Serie.FirstOrDefaultAsync(
                    s => s.PacientID == patient.PacientID && s.Name == seriesName && !s.Odstraneno, ct);
                if (existingSeries is not null)
                {
                    row.PacientID = patient.PacientID;
                    row.SerieID = existingSeries.SerieID;

                    // A further course of an existing series (C2.2 after C2.1) is added to that series.
                    if (ImportParsing.NamesCourse(parsed.CourseId) && !await CourseExistsAsync(existingSeries.SerieID, parsed.CourseId, ct))
                    {
                        newCourse = new Kurz { SerieID = existingSeries.SerieID, Name = parsed.CourseId };
                        _db.Kurzy.Add(newCourse);
                        row.Stav = ImportStav.Zpracovano;
                        row.Vysledek = $"Série {seriesName} již existovala, založen nový kurz {parsed.CourseId}.{warning}";
                        await _db.SaveChangesAsync(ct);
                        newCourse = null;
                        return;
                    }

                    row.Stav = ImportStav.Duplicita;
                    row.Vysledek = $"Série {seriesName} u pacienta {patient.FullName} již existuje — nic nebylo založeno";
                    await _db.SaveChangesAsync(ct);
                    return;
                }

                // Rule 2: the patient exists → only create the series.
                message = "Pacient již existoval, založena nová série";
            }

            newSeries = new Serie { Pacient = patient, Name = seriesName, CtSimDatum = parsed.CtSimDatum };
            _db.Serie.Add(newSeries);

            // The course itself (location, technique and machine are filled in later during planning).
            newCourse = new Kurz { Serie = newSeries, Name = parsed.CourseId };
            _db.Kurzy.Add(newCourse);

            row.Stav = ImportStav.Zpracovano;
            row.Vysledek = $"{message} {seriesName} (kurz {parsed.CourseId}).{warning}";

            // The patient, the series and the log row are saved together — all or nothing.
            await _db.SaveChangesAsync(ct);
            int seriesId = newSeries.SerieID;

            // Saved — there is nothing to undo from here on.
            newPatient = null;
            newSeries = null;
            newCourse = null;

            row.PacientID = patient.PacientID;
            row.SerieID = seriesId;
            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Undo the unsaved additions so the error row can still be saved; the row stays retryable.
            if (newCourse is not null)
            {
                _db.Kurzy.Remove(newCourse);
            }

            if (newSeries is not null)
            {
                _db.Serie.Remove(newSeries);
            }

            if (newPatient is not null)
            {
                _db.Pacienti.Remove(newPatient);
            }

            row.Stav = ImportStav.Chyba;
            row.Vysledek = $"Chyba při zpracování: {ex.GetBaseException().Message}";
            await _db.SaveChangesAsync(ct);
        }
    }
    private Task<bool> CourseExistsAsync(int seriesId, string courseName, CancellationToken ct) =>
        _db.Kurzy.AnyAsync(course => course.SerieID == seriesId && course.Name == courseName && course.Aktivni, ct);

    /// <summary>
    /// The columns of the row hold cleaned-up values (an unreadable date is dropped, a long name is cut), so
    /// validating them would let invalid data pass on a retry. The payload is what really arrived.
    /// </summary>
    private static ImportPacientItem ReadReceivedItem(ImportZaznam row)
    {
        try
        {
            if (JsonSerializer.Deserialize<ImportPacientItem>(row.Payload) is { PatientId: not null } received)
            {
                return received;
            }
        }
        catch (JsonException)
        {
            // An unreadable payload falls back to the stored columns below.
        }

        return new ImportPacientItem(
            row.RodneCislo,
            row.LastName,
            row.FirstName,
            row.CourseId,
            row.CtSimDatum?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
    }
}

/// <summary>Rejects import rows on behalf of the operator; nothing is created from them.</summary>
public class ZamitnoutImportHandler : IRequestHandler<ZamitnoutImportCommand, IReadOnlyList<ImportZpracovaniVysledekDto>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    /// <summary>Initializes a new instance of the <see cref="ZamitnoutImportHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="currentUser">The operator who rejected the rows.</param>
    public ZamitnoutImportHandler(IAppDbContext db, ICurrentUserService currentUser)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(currentUser);

        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>
    /// Marks the waiting and failed rows as rejected. Rows in any other state are left as they are and
    /// reported with their current state.
    /// </summary>
    /// <param name="cmd">The identifiers of the rejected rows.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The outcome of every requested row, including the ones that were not found.</returns>
    public async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> Handle(ZamitnoutImportCommand cmd, CancellationToken ct)
    {
        List<int> ids = cmd.Ids.Distinct().ToList();
        List<ImportZaznam> rows = await _db.ImportZaznamy.Where(x => ids.Contains(x.ImportZaznamID)).ToListAsync(ct);
        var results = new List<ImportZpracovaniVysledekDto>();

        foreach (int id in ids)
        {
            ImportZaznam? row = rows.FirstOrDefault(x => x.ImportZaznamID == id);
            if (row is null)
            {
                results.Add(new(id, ImportZpracovaniStav.NotFound, "Záznam neexistuje", null, null));
                continue;
            }

            if (row.Stav is ImportStav.Prijato or ImportStav.Chyba)
            {
                row.Stav = ImportStav.Zamitnuto;
                row.Vysledek = "Zamítnuto obsluhou";
                row.ZpracovanoDatumCas = DateTime.UtcNow;
                row.ZpracovalKym = _currentUser.UserName;
            }

            results.Add(new(row.ImportZaznamID, ImportMapper.ToZpracovaniStav(row.Stav), row.Vysledek, row.PacientID, row.SerieID));
        }

        await _db.SaveChangesAsync(ct);
        return results;
    }
}

/// <summary>Reads the operator's list of import rows.</summary>
public class GetImportListHandler : IRequestHandler<GetImportListQuery, PagedResult<ImportZaznamDto>>
{
    private const int MaxPageSize = 500;

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetImportListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetImportListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Reads one page of import rows, newest first, and adds a preview of what confirming each row would do:
    /// whether the patient and the series already exist.
    /// </summary>
    /// <param name="q">The filters and the page; an out-of-range page or page size is corrected.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The rows of the page and the number of all matching rows.</returns>
    public async Task<PagedResult<ImportZaznamDto>> Handle(GetImportListQuery q, CancellationToken ct)
    {
        IQueryable<ImportZaznam> query = _db.ImportZaznamy.AsNoTracking();
        if (q.Stav is ImportStav state)
        {
            query = query.Where(z => z.Stav == state);
        }

        if (q.ImportDavkaId.HasValue)
        {
            query = query.Where(z => z.ImportDavkaID == q.ImportDavkaId);
        }

        int page = Math.Max(1, q.Page);
        int pageSize = Math.Clamp(q.PageSize, 1, MaxPageSize);
        int total = await query.CountAsync(ct);
        List<ImportZaznam> items = await query
            .OrderByDescending(z => z.PrijatoDatumCas)
            .ThenByDescending(z => z.ImportZaznamID)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        // Preview for the operator: what will happen when this row is confirmed.
        List<string> birthNumbers = items.Select(z => z.RodneCislo).Distinct().ToList();
        var patients = await _db.Pacienti.AsNoTracking()
            .Where(p => birthNumbers.Contains(p.RodneCislo))
            .Select(p => new { p.PacientID, p.RodneCislo })
            .ToListAsync(ct);
        List<int> patientIds = patients.Select(p => p.PacientID).ToList();
        var existingSeries = await _db.Serie.AsNoTracking()
            .Where(s => patientIds.Contains(s.PacientID) && !s.Odstraneno)
            .Select(s => new { s.SerieID, s.PacientID, s.Name })
            .ToListAsync(ct);
        List<int> seriesIds = existingSeries.Select(s => s.SerieID).ToList();
        var existingCourses = await _db.Kurzy.AsNoTracking()
            .Where(k => seriesIds.Contains(k.SerieID) && k.Aktivni)
            .Select(k => new { k.SerieID, k.Name })
            .ToListAsync(ct);

        List<ImportZaznamDto> dtos = items.Select(z =>
        {
            var patient = patients.FirstOrDefault(p => p.RodneCislo == z.RodneCislo);
            string seriesName = ImportParsing.SerieName(z.CourseId);
            var series = patient is null
                ? null
                : existingSeries.FirstOrDefault(s => s.PacientID == patient.PacientID && s.Name == seriesName);

            // An identifier that names only the series cannot add a course, so the series itself is the duplicate.
            bool courseExists = series is not null
                && (!ImportParsing.NamesCourse(z.CourseId) || existingCourses.Any(k => k.SerieID == series.SerieID && k.Name == z.CourseId));
            return new ImportZaznamDto(
                z.ImportZaznamID, z.Zdroj, z.DavkaID, z.ImportDavkaID, z.RodneCislo, z.LastName, z.FirstName, z.CourseId,
                z.CtSimDatum, z.Stav, z.Vysledek, z.PrijatoDatumCas, z.ZpracovanoDatumCas, z.ZpracovalKym,
                z.PacientID, z.SerieID, patient is not null, series is not null, courseExists);
        }).ToList();

        return new PagedResult<ImportZaznamDto>(dtos, total, page, pageSize);
    }
}
