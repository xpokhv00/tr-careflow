using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Validation and normalisation of incoming import data (shared by API and CSV import).</summary>
public static class ImportParsing
{
    private static readonly string[] DateFormats = ["yyyy-MM-dd", "dd.MM.yyyy", "d.M.yyyy"];

    public record Parsed(string RodneCislo, string LastName, string FirstName, string CourseId, DateOnly? CtSimDatum, List<string> Chyby);

    public static Parsed Parse(ImportPacientItem item)
    {
        var chyby = new List<string>();

        // Rodné číslo may come with a slash (900101/1234) — store digits only.
        var rc = (item.PatientId ?? "").Replace("/", "").Trim();
        if (!Regex.IsMatch(rc, @"^\d{10}$"))
            chyby.Add($"patientId musí mít 10 číslic (přijato: '{item.PatientId}')");

        var last = (item.LastName ?? "").Trim();
        var first = (item.FirstName ?? "").Trim();
        // courseId = "<serie>.<kurz>", serie is always "C" + number: e.g. "C2.1" (also accepts "c 2.1").
        var course = Regex.Replace(item.CourseId ?? "", @"\s+", "").ToUpperInvariant();
        if (last.Length == 0) chyby.Add("lastName je povinné");
        if (first.Length == 0) chyby.Add("firstName je povinné");
        if (course.Length == 0) chyby.Add("courseId je povinné");
        else if (!CourseIdRegex.IsMatch(course))
            chyby.Add($"courseId musí mít tvar série.kurz, např. C2.1 (přijato: '{item.CourseId}')");
        if (last.Length > 100) chyby.Add("lastName je delší než 100 znaků");
        if (first.Length > 100) chyby.Add("firstName je delší než 100 znaků");
        if (course.Length > 255) chyby.Add("courseId je delší než 255 znaků");

        DateOnly? ctSim = null;
        if (!string.IsNullOrWhiteSpace(item.CtSimDate))
        {
            if (DateOnly.TryParseExact(item.CtSimDate.Trim(), DateFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
                ctSim = d;
            else
                chyby.Add($"ctSimDate má neplatný formát (přijato: '{item.CtSimDate}', očekáváno RRRR-MM-DD nebo DD.MM.RRRR)");
        }

        return new Parsed(rc, Truncate(last, 100), Truncate(first, 100), Truncate(course, 255), ctSim, chyby);
    }

    private static string Truncate(string s, int max) => s.Length <= max ? s : s[..max];

    private static readonly Regex CourseIdRegex = new(@"^C\d+\.\d+$", RegexOptions.Compiled);

    /// <summary>
    /// External systems send the course id (e.g. "C2.1" = course 1 of serie C2).
    /// The serie name is the part before the first dot ("C2"); without a dot the whole id is used.
    /// </summary>
    public static string SerieName(string courseId)
    {
        var dot = courseId.IndexOf('.');
        return dot > 0 ? courseId[..dot] : courseId;
    }

    private static readonly string[] CsvColumns = ["PatientId", "LastName", "FirstName", "CourseId", "CtSimDate"];

    /// <summary>
    /// Parses a CSV batch file (header row + data rows, separated by ';' or ',').
    /// Header: PatientId;LastName;FirstName;CourseId;CtSimDate (any order, case-insensitive).
    /// Returns a file-level error when the file cannot be used at all; row-level problems are
    /// left to <see cref="Parse"/> so they get logged per record.
    /// </summary>
    public static (List<ImportPacientItem> Polozky, string? Chyba) ParseCsv(string text)
    {
        var lines = text.Replace("\r\n", "\n").Replace('\r', '\n')
            .Split('\n')
            .Select(l => l.Trim())
            .Where(l => l.Length > 0)
            .ToList();
        if (lines.Count == 0)
            return ([], "Soubor je prázdný");

        var header = lines[0].TrimStart('﻿');
        var sep = header.Count(c => c == ';') >= header.Count(c => c == ',') ? ';' : ',';
        var cols = SplitCsv(header, sep);

        var index = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (var i = 0; i < cols.Count; i++) index.TryAdd(cols[i], i);
        var chybi = CsvColumns.Where(c => !index.ContainsKey(c)).ToList();
        if (chybi.Count > 0)
            return ([], $"V hlavičce chybí sloupce: {string.Join(", ", chybi)} (očekáváno: {string.Join(sep, CsvColumns)})");
        if (lines.Count == 1)
            return ([], "Soubor neobsahuje žádné záznamy (jen hlavičku)");

        var polozky = lines.Skip(1).Select(line =>
        {
            var v = SplitCsv(line, sep);
            string? Get(string col) => index[col] < v.Count ? v[index[col]] : null;
            return new ImportPacientItem(Get("PatientId"), Get("LastName"), Get("FirstName"), Get("CourseId"), Get("CtSimDate"));
        }).ToList();

        return (polozky, null);
    }

    /// <summary>Splits one CSV line; supports values in double quotes (with "" as an escaped quote).</summary>
    private static List<string> SplitCsv(string line, char sep)
    {
        var result = new List<string>();
        var sb = new System.Text.StringBuilder();
        var inQuotes = false;
        for (var i = 0; i < line.Length; i++)
        {
            var c = line[i];
            if (inQuotes)
            {
                if (c == '"' && i + 1 < line.Length && line[i + 1] == '"') { sb.Append('"'); i++; }
                else if (c == '"') inQuotes = false;
                else sb.Append(c);
            }
            else if (c == '"') inQuotes = true;
            else if (c == sep) { result.Add(sb.ToString().Trim()); sb.Clear(); }
            else sb.Append(c);
        }
        result.Add(sb.ToString().Trim());
        return result;
    }
}

public class ZalogovatChybnouDavkuHandler : IRequestHandler<ZalogovatChybnouDavkuCommand, int>
{
    private readonly IAppDbContext _db;
    public ZalogovatChybnouDavkuHandler(IAppDbContext db) => _db = db;

    public async Task<int> Handle(ZalogovatChybnouDavkuCommand cmd, CancellationToken ct)
    {
        var davka = new ImportDavka
        {
            Zdroj = cmd.Zdroj, Typ = cmd.Typ, DavkaID = cmd.DavkaId, HashSouboru = cmd.HashSouboru,
            PrijatoDatumCas = DateTime.UtcNow, Stav = ImportDavkaStav.Chyba, Chyba = cmd.Chyba
        };
        _db.ImportDavky.Add(davka);
        await _db.SaveChangesAsync(ct);
        return davka.ImportDavkaID;
    }
}

public class ZnovuNacistDavkuHandler : IRequestHandler<ZnovuNacistDavkuCommand, ImportDavkaDto>
{
    private readonly IAppDbContext _db;
    public ZnovuNacistDavkuHandler(IAppDbContext db) => _db = db;

    public async Task<ImportDavkaDto> Handle(ZnovuNacistDavkuCommand cmd, CancellationToken ct)
    {
        var d = await _db.ImportDavky.FirstOrDefaultAsync(x => x.ImportDavkaID == cmd.ImportDavkaId, ct)
            ?? throw new KeyNotFoundException($"Dávka {cmd.ImportDavkaId} neexistuje");

        // The folder watcher skips files whose hash matches a logged batch. Forgetting the hash
        // makes it read the (still present) file again on the next check. Rows already received
        // are not duplicated — receiving is idempotent.
        if (d.Typ == "CSV" && d.HashSouboru is not null)
        {
            d.HashSouboru = null;
            d.SouborAkce = "Naplánováno opakované načtení — soubor bude načten při další kontrole složky";
            await _db.SaveChangesAsync(ct);
        }

        var cekajici = await _db.ImportZaznamy.CountAsync(z => z.ImportDavkaID == d.ImportDavkaID && z.Stav == ImportStav.Prijato, ct);
        return GetImportDavkyHandler.ToDto(d, cekajici);
    }
}

public class GetImportDavkyHandler : IRequestHandler<GetImportDavkyQuery, PagedResult<ImportDavkaDto>>
{
    private readonly IAppDbContext _db;
    public GetImportDavkyHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<ImportDavkaDto>> Handle(GetImportDavkyQuery q, CancellationToken ct)
    {
        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, 500);
        var query = _db.ImportDavky.AsNoTracking();
        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(d => d.PrijatoDatumCas).ThenByDescending(d => d.ImportDavkaID)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);

        var ids = items.Select(d => d.ImportDavkaID).ToList();
        var cekajici = await _db.ImportZaznamy.AsNoTracking()
            .Where(z => z.ImportDavkaID != null && ids.Contains(z.ImportDavkaID.Value) && z.Stav == ImportStav.Prijato)
            .GroupBy(z => z.ImportDavkaID!.Value)
            .Select(g => new { Id = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count, ct);

        return new PagedResult<ImportDavkaDto>(
            items.Select(d => ToDto(d, cekajici.GetValueOrDefault(d.ImportDavkaID))).ToList(), total, page, pageSize);
    }

    internal static ImportDavkaDto ToDto(ImportDavka d, int cekajici) => new(
        d.ImportDavkaID, d.Zdroj, d.Typ, d.DavkaID, d.PrijatoDatumCas, d.Stav,
        d.PocetZaznamu, d.PocetNovych, d.PocetAktualizovanych, d.PocetIgnorovanych, d.PocetChyb,
        d.Chyba, d.SouborAkce, cekajici);
}

public class PrijmoutImportHandler : IRequestHandler<PrijmoutImportCommand, ImportPrijemDto>
{
    private readonly IAppDbContext _db;
    public PrijmoutImportHandler(IAppDbContext db) => _db = db;

    public async Task<ImportPrijemDto> Handle(PrijmoutImportCommand cmd, CancellationToken ct)
    {
        var vysledky = new List<ImportPrijemVysledekDto>();
        int prijato = 0, aktualizovano = 0, ignorovano = 0, chybne = 0;
        var now = DateTime.UtcNow;

        // Batch log row first, so every received record can point to the batch it came in.
        var davka = new ImportDavka
        {
            Zdroj = cmd.Zdroj, Typ = cmd.Typ, DavkaID = cmd.DavkaId, HashSouboru = cmd.HashSouboru,
            PrijatoDatumCas = now, Stav = ImportDavkaStav.Prijato, PocetZaznamu = cmd.Polozky.Count
        };
        _db.ImportDavky.Add(davka);
        await _db.SaveChangesAsync(ct);

        foreach (var item in cmd.Polozky)
        {
            var p = ImportParsing.Parse(item);
            var payload = JsonSerializer.Serialize(item);

            if (p.Chyby.Count > 0)
            {
                // Invalid data is still logged so the operator can see what arrived and why it failed.
                var err = new ImportZaznam
                {
                    Zdroj = cmd.Zdroj, DavkaID = cmd.DavkaId, ImportDavkaID = davka.ImportDavkaID,
                    RodneCislo = Truncate(p.RodneCislo, 20), LastName = p.LastName, FirstName = p.FirstName,
                    CourseId = p.CourseId, CtSimDatum = p.CtSimDatum,
                    Stav = ImportStav.Chyba, Vysledek = string.Join("; ", p.Chyby),
                    PrijatoDatumCas = now, Payload = payload
                };
                _db.ImportZaznamy.Add(err);
                await _db.SaveChangesAsync(ct);
                vysledky.Add(new(err.ImportZaznamID, item.PatientId, item.CourseId, null, null, "Chyba", err.Vysledek));
                chybne++;
                continue;
            }

            // Idempotency: the same patient + course must not pile up as multiple pending rows.
            var existing = await _db.ImportZaznamy
                .Where(z => z.RodneCislo == p.RodneCislo && z.CourseId == p.CourseId
                         && (z.Stav == ImportStav.Prijato || z.Stav == ImportStav.Zpracovano || z.Stav == ImportStav.Duplicita))
                .OrderByDescending(z => z.ImportZaznamID)
                .FirstOrDefaultAsync(ct);

            if (existing is { Stav: ImportStav.Prijato })
            {
                // Still waiting for confirmation — refresh with the latest data (e.g. rescheduled CT sim).
                existing.LastName = p.LastName;
                existing.FirstName = p.FirstName;
                existing.CtSimDatum = p.CtSimDatum;
                existing.Zdroj = cmd.Zdroj;
                existing.DavkaID = cmd.DavkaId;
                existing.ImportDavkaID = davka.ImportDavkaID;
                existing.PrijatoDatumCas = now;
                existing.Payload = payload;
                await _db.SaveChangesAsync(ct);
                vysledky.Add(new(existing.ImportZaznamID, p.RodneCislo, p.CourseId, ImportParsing.SerieName(p.CourseId), p.CourseId, "Aktualizovano",
                    "Záznam již čekal na zpracování — údaje byly aktualizovány"));
                aktualizovano++;
                continue;
            }

            if (existing is not null)
            {
                vysledky.Add(new(existing.ImportZaznamID, p.RodneCislo, p.CourseId, ImportParsing.SerieName(p.CourseId), p.CourseId, "Ignorovano",
                    $"Záznam již byl zpracován ({existing.Stav}) — nový záznam nebyl vytvořen"));
                ignorovano++;
                continue;
            }

            var zaznam = new ImportZaznam
            {
                Zdroj = cmd.Zdroj, DavkaID = cmd.DavkaId, ImportDavkaID = davka.ImportDavkaID,
                RodneCislo = p.RodneCislo, LastName = p.LastName, FirstName = p.FirstName,
                CourseId = p.CourseId, CtSimDatum = p.CtSimDatum,
                Stav = ImportStav.Prijato, PrijatoDatumCas = now, Payload = payload
            };
            _db.ImportZaznamy.Add(zaznam);
            await _db.SaveChangesAsync(ct);
            vysledky.Add(new(zaznam.ImportZaznamID, p.RodneCislo, p.CourseId, ImportParsing.SerieName(p.CourseId), p.CourseId, "Prijato", "Čeká na potvrzení obsluhou"));
            prijato++;
        }

        davka.PocetNovych = prijato;
        davka.PocetAktualizovanych = aktualizovano;
        davka.PocetIgnorovanych = ignorovano;
        davka.PocetChyb = chybne;
        if (chybne > 0)
        {
            davka.Stav = chybne == cmd.Polozky.Count ? ImportDavkaStav.Chyba : ImportDavkaStav.CastecneChyba;
            davka.Chyba = $"{chybne} z {cmd.Polozky.Count} záznamů obsahuje chybu — viz záznamy ve stavu Chyba";
        }
        await _db.SaveChangesAsync(ct);

        return new ImportPrijemDto(davka.ImportDavkaID, cmd.Zdroj, cmd.DavkaId, prijato, aktualizovano, ignorovano, chybne, vysledky);
    }

    private static string Truncate(string s, int max) => s.Length <= max ? s : s[..max];
}

public class ZpracovatImportHandler : IRequestHandler<ZpracovatImportCommand, IReadOnlyList<ImportZpracovaniVysledekDto>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public ZpracovatImportHandler(IAppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> Handle(ZpracovatImportCommand cmd, CancellationToken ct)
    {
        var vysledky = new List<ImportZpracovaniVysledekDto>();

        foreach (var id in cmd.Ids.Distinct())
        {
            var z = await _db.ImportZaznamy.FirstOrDefaultAsync(x => x.ImportZaznamID == id, ct);
            if (z is null)
            {
                vysledky.Add(new(id, "NotFound", "Záznam neexistuje", null, null));
                continue;
            }

            // Only pending rows and failed rows (retry) can be processed.
            if (z.Stav is not (ImportStav.Prijato or ImportStav.Chyba))
            {
                vysledky.Add(new(id, z.Stav, $"Záznam je již ve stavu {z.Stav} — nezpracováno znovu", z.PacientID, z.SerieID));
                continue;
            }

            await ZpracovatAsync(z, ct);
            vysledky.Add(new(z.ImportZaznamID, z.Stav, z.Vysledek, z.PacientID, z.SerieID));
        }

        return vysledky;
    }

    private async Task ZpracovatAsync(ImportZaznam z, CancellationToken ct)
    {
        z.ZpracovanoDatumCas = DateTime.UtcNow;
        z.ZpracovalKym = _currentUser.UserName;

        // Re-validate from the stored row (a Chyba row may have been invalid on arrival).
        var p = ImportParsing.Parse(new ImportPacientItem(
            z.RodneCislo, z.LastName, z.FirstName, z.CourseId, z.CtSimDatum?.ToString("yyyy-MM-dd")));
        if (p.Chyby.Count > 0)
        {
            z.Stav = ImportStav.Chyba;
            z.Vysledek = string.Join("; ", p.Chyby);
            await _db.SaveChangesAsync(ct);
            return;
        }

        // courseId "C2.1" = serie "C2" + course "C2.1" (courses are stored under the full name, as in the migrated data).
        var serieName = ImportParsing.SerieName(p.CourseId);
        var kurzName = p.CourseId;

        Pacient? novyPacient = null;
        Serie? novaSerie = null;
        Kurz? novyKurz = null;
        Serie? upravenaSerie = null;
        DateOnly? puvodniCtSim = null;
        try
        {
            var pacient = await _db.Pacienti.FirstOrDefaultAsync(x => x.RodneCislo == p.RodneCislo, ct);
            Serie? serie = null;
            string zprava;
            var poznamky = new List<string>();

            if (pacient is null)
            {
                // Rule 1: patient doesn't exist → create patient + serie + course.
                novyPacient = new Pacient { RodneCislo = p.RodneCislo, LastName = p.LastName, FirstName = p.FirstName };
                _db.Pacienti.Add(novyPacient);
                pacient = novyPacient;
                zprava = $"Založen nový pacient, série {serieName} a kurz {kurzName}";
            }
            else
            {
                if (!string.Equals(pacient.LastName, p.LastName, StringComparison.OrdinalIgnoreCase)
                    || !string.Equals(pacient.FirstName, p.FirstName, StringComparison.OrdinalIgnoreCase))
                    poznamky.Add($"Pozor: jméno v aplikaci je {pacient.FullName}, v importu {p.LastName} {p.FirstName}.");

                serie = await _db.Serie.FirstOrDefaultAsync(
                    s => s.PacientID == pacient.PacientID && s.Name == serieName && !s.Odstraneno, ct);

                if (serie is null)
                {
                    // Rule 2: patient exists, serie doesn't → create serie + course.
                    zprava = $"Pacient již existoval, založena série {serieName} a kurz {kurzName}";
                }
                else
                {
                    var kurz = await _db.Kurzy.FirstOrDefaultAsync(
                        k => k.SerieID == serie.SerieID && k.Name == kurzName && k.Aktivni, ct);
                    if (kurz is not null)
                    {
                        // Rule 4: serie and course both exist → never create a duplicate, tell the operator.
                        z.Stav = ImportStav.Duplicita;
                        z.PacientID = pacient.PacientID;
                        z.SerieID = serie.SerieID;
                        z.Vysledek = $"Série {serieName} s kurzem {kurzName} u pacienta {pacient.FullName} již existuje — nic nebylo založeno";
                        await _db.SaveChangesAsync(ct);
                        return;
                    }

                    // Rule 3: serie exists, course doesn't → add the course to the existing serie.
                    zprava = $"Série {serieName} již existovala, přidán kurz {kurzName}";
                    if (p.CtSimDatum.HasValue)
                    {
                        if (serie.CtSimDatum is null)
                        {
                            upravenaSerie = serie;
                            puvodniCtSim = serie.CtSimDatum;
                            serie.CtSimDatum = p.CtSimDatum;
                            poznamky.Add($"Doplněno datum CT simulace {p.CtSimDatum:dd.MM.yyyy}.");
                        }
                        else if (serie.CtSimDatum != p.CtSimDatum)
                        {
                            poznamky.Add($"Pozor: série má CT simulaci {serie.CtSimDatum:dd.MM.yyyy}, import uvádí {p.CtSimDatum:dd.MM.yyyy} — ponecháno beze změny.");
                        }
                    }
                }
            }

            if (serie is null)
            {
                novaSerie = new Serie { Pacient = pacient, Name = serieName, CtSimDatum = p.CtSimDatum };
                _db.Serie.Add(novaSerie);
                serie = novaSerie;
            }
            // The course itself (location/technique/machine are filled in later during planning).
            novyKurz = new Kurz { Serie = serie, Name = kurzName };
            _db.Kurzy.Add(novyKurz);

            z.Stav = ImportStav.Zpracovano;
            z.Vysledek = poznamky.Count == 0 ? $"{zprava}." : $"{zprava}. {string.Join(" ", poznamky)}";
            // Patient, serie, course and the log row are saved together — all or nothing.
            await _db.SaveChangesAsync(ct);
            novyPacient = null; // saved — nothing to undo from here on
            novaSerie = null;
            novyKurz = null;
            upravenaSerie = null;

            z.PacientID = pacient.PacientID;
            z.SerieID = serie.SerieID;
            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (ex is not (OperationCanceledException or ClinicalStoreException))
        {
            // Undo the unsaved changes so the error row can still be saved; the row stays retryable.
            if (novyKurz is not null) _db.Kurzy.Remove(novyKurz);
            if (novaSerie is not null) _db.Serie.Remove(novaSerie);
            if (novyPacient is not null) _db.Pacienti.Remove(novyPacient);
            if (upravenaSerie is not null) upravenaSerie.CtSimDatum = puvodniCtSim;
            z.Stav = ImportStav.Chyba;
            z.Vysledek = $"Chyba při zpracování: {ex.GetBaseException().Message}";
            await _db.SaveChangesAsync(ct);
        }
    }
}

public class ZamitnoutImportHandler : IRequestHandler<ZamitnoutImportCommand, IReadOnlyList<ImportZpracovaniVysledekDto>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public ZamitnoutImportHandler(IAppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> Handle(ZamitnoutImportCommand cmd, CancellationToken ct)
    {
        var ids = cmd.Ids.Distinct().ToList();
        var zaznamy = await _db.ImportZaznamy.Where(x => ids.Contains(x.ImportZaznamID)).ToListAsync(ct);
        var vysledky = new List<ImportZpracovaniVysledekDto>();

        foreach (var id in ids)
        {
            var z = zaznamy.FirstOrDefault(x => x.ImportZaznamID == id);
            if (z is null)
            {
                vysledky.Add(new(id, "NotFound", "Záznam neexistuje", null, null));
                continue;
            }
            if (z.Stav is ImportStav.Prijato or ImportStav.Chyba)
            {
                z.Stav = ImportStav.Zamitnuto;
                z.Vysledek = "Zamítnuto obsluhou";
                z.ZpracovanoDatumCas = DateTime.UtcNow;
                z.ZpracovalKym = _currentUser.UserName;
            }
            vysledky.Add(new(z.ImportZaznamID, z.Stav, z.Vysledek, z.PacientID, z.SerieID));
        }

        await _db.SaveChangesAsync(ct);
        return vysledky;
    }
}

public class GetImportListHandler : IRequestHandler<GetImportListQuery, PagedResult<ImportZaznamDto>>
{
    private readonly IAppDbContext _db;
    public GetImportListHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<ImportZaznamDto>> Handle(GetImportListQuery q, CancellationToken ct)
    {
        var query = _db.ImportZaznamy.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(q.Stav))
            query = query.Where(z => z.Stav == q.Stav);
        if (q.ImportDavkaId.HasValue)
            query = query.Where(z => z.ImportDavkaID == q.ImportDavkaId);

        var page = Math.Max(1, q.Page);
        var pageSize = Math.Clamp(q.PageSize, 1, 500);
        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(z => z.PrijatoDatumCas).ThenByDescending(z => z.ImportZaznamID)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);

        // Preview for the operator: what will happen when this row is confirmed.
        var rcs = items.Select(z => z.RodneCislo).Distinct().ToList();
        var pacienti = await _db.Pacienti.AsNoTracking()
            .Where(p => rcs.Contains(p.RodneCislo))
            .Select(p => new { p.PacientID, p.RodneCislo })
            .ToListAsync(ct);
        var pacientIds = pacienti.Select(p => p.PacientID).ToList();
        var serie = await _db.Serie.AsNoTracking()
            .Where(s => pacientIds.Contains(s.PacientID) && !s.Odstraneno)
            .Select(s => new { s.SerieID, s.PacientID, s.Name })
            .ToListAsync(ct);
        var serieIds = serie.Select(s => s.SerieID).ToList();
        var kurzy = await _db.Kurzy.AsNoTracking()
            .Where(k => serieIds.Contains(k.SerieID) && k.Aktivni)
            .Select(k => new { k.SerieID, k.Name })
            .ToListAsync(ct);

        var jmeno = await UzivatelNames.ResolverAsync(_db, items.Select(z => z.ZpracovalKym), ct);
        var dtos = items.Select(z =>
        {
            var pac = pacienti.FirstOrDefault(p => p.RodneCislo == z.RodneCislo);
            var serieName = ImportParsing.SerieName(z.CourseId);
            var s = pac is null ? null : serie.FirstOrDefault(x => x.PacientID == pac.PacientID && x.Name == serieName);
            var kurzExistuje = s is not null && kurzy.Any(k => k.SerieID == s.SerieID && k.Name == z.CourseId);
            return new ImportZaznamDto(
                z.ImportZaznamID, z.Zdroj, z.DavkaID, z.ImportDavkaID, z.RodneCislo, z.LastName, z.FirstName, z.CourseId,
                z.CtSimDatum, z.Stav, z.Vysledek, z.PrijatoDatumCas, z.ZpracovanoDatumCas, jmeno(z.ZpracovalKym),
                z.PacientID, z.SerieID, pac is not null, s is not null, kurzExistuje, serieName);
        }).ToList();

        return new PagedResult<ImportZaznamDto>(dtos, total, page, pageSize);
    }
}
