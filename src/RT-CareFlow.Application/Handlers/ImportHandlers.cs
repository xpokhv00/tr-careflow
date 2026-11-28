using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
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
        var course = (item.CourseId ?? "").Trim();
        if (last.Length == 0) chyby.Add("lastName je povinné");
        if (first.Length == 0) chyby.Add("firstName je povinné");
        if (course.Length == 0) chyby.Add("courseId je povinné");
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

    /// <summary>
    /// External systems send the course id (e.g. "C2.1" = course 1 of serie C2).
    /// The serie name is the part before the first dot ("C2"); without a dot the whole id is used.
    /// </summary>
    public static string SerieName(string courseId)
    {
        var dot = courseId.IndexOf('.');
        return dot > 0 ? courseId[..dot] : courseId;
    }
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

        foreach (var item in cmd.Polozky)
        {
            var p = ImportParsing.Parse(item);
            var payload = JsonSerializer.Serialize(item);

            if (p.Chyby.Count > 0)
            {
                // Invalid data is still logged so the operator can see what arrived and why it failed.
                var err = new ImportZaznam
                {
                    Zdroj = cmd.Zdroj, DavkaID = cmd.DavkaId,
                    RodneCislo = Truncate(p.RodneCislo, 20), LastName = p.LastName, FirstName = p.FirstName,
                    CourseId = p.CourseId, CtSimDatum = p.CtSimDatum,
                    Stav = ImportStav.Chyba, Vysledek = string.Join("; ", p.Chyby),
                    PrijatoDatumCas = now, Payload = payload
                };
                _db.ImportZaznamy.Add(err);
                await _db.SaveChangesAsync(ct);
                vysledky.Add(new(err.ImportZaznamID, item.PatientId, item.CourseId, "Chyba", err.Vysledek));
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
                existing.PrijatoDatumCas = now;
                existing.Payload = payload;
                await _db.SaveChangesAsync(ct);
                vysledky.Add(new(existing.ImportZaznamID, p.RodneCislo, p.CourseId, "Aktualizovano",
                    "Záznam již čekal na zpracování — údaje byly aktualizovány"));
                aktualizovano++;
                continue;
            }

            if (existing is not null)
            {
                vysledky.Add(new(existing.ImportZaznamID, p.RodneCislo, p.CourseId, "Ignorovano",
                    $"Záznam již byl zpracován ({existing.Stav}) — nový záznam nebyl vytvořen"));
                ignorovano++;
                continue;
            }

            var zaznam = new ImportZaznam
            {
                Zdroj = cmd.Zdroj, DavkaID = cmd.DavkaId,
                RodneCislo = p.RodneCislo, LastName = p.LastName, FirstName = p.FirstName,
                CourseId = p.CourseId, CtSimDatum = p.CtSimDatum,
                Stav = ImportStav.Prijato, PrijatoDatumCas = now, Payload = payload
            };
            _db.ImportZaznamy.Add(zaznam);
            await _db.SaveChangesAsync(ct);
            vysledky.Add(new(zaznam.ImportZaznamID, p.RodneCislo, p.CourseId, "Prijato", "Čeká na potvrzení obsluhou"));
            prijato++;
        }

        return new ImportPrijemDto(cmd.Zdroj, cmd.DavkaId, prijato, aktualizovano, ignorovano, chybne, vysledky);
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

        Pacient? novyPacient = null;
        Serie? novaSerie = null;
        Kurz? novyKurz = null;
        var serieName = ImportParsing.SerieName(p.CourseId);
        try
        {
            var pacient = await _db.Pacienti.FirstOrDefaultAsync(x => x.RodneCislo == p.RodneCislo, ct);
            string zprava;
            string poznamka = "";

            if (pacient is null)
            {
                // Rule 1: patient doesn't exist → create patient + serie.
                novyPacient = new Pacient { RodneCislo = p.RodneCislo, LastName = p.LastName, FirstName = p.FirstName };
                _db.Pacienti.Add(novyPacient);
                pacient = novyPacient;
                zprava = "Založen nový pacient a série";
            }
            else
            {
                // Rule 3: serie already exists → never create a duplicate, tell the operator.
                var serie = await _db.Serie.FirstOrDefaultAsync(
                    s => s.PacientID == pacient.PacientID && s.Name == serieName && !s.Odstraneno, ct);
                if (serie is not null)
                {
                    z.Stav = ImportStav.Duplicita;
                    z.PacientID = pacient.PacientID;
                    z.SerieID = serie.SerieID;
                    z.Vysledek = $"Série {serieName} u pacienta {pacient.FullName} již existuje — nic nebylo založeno";
                    await _db.SaveChangesAsync(ct);
                    return;
                }

                // Rule 2: patient exists → only create the serie.
                zprava = "Pacient již existoval, založena nová série";
                if (!string.Equals(pacient.LastName, p.LastName, StringComparison.OrdinalIgnoreCase)
                    || !string.Equals(pacient.FirstName, p.FirstName, StringComparison.OrdinalIgnoreCase))
                    poznamka = $" Pozor: jméno v aplikaci je {pacient.FullName}, v importu {p.LastName} {p.FirstName}.";
            }

            novaSerie = new Serie { Pacient = pacient, Name = serieName, CtSimDatum = p.CtSimDatum };
            _db.Serie.Add(novaSerie);
            // The course itself (location/technique/machine are filled in later during planning).
            novyKurz = new Kurz { Serie = novaSerie, Name = p.CourseId };
            _db.Kurzy.Add(novyKurz);

            z.Stav = ImportStav.Zpracovano;
            z.Vysledek = $"{zprava} {serieName} (kurz {p.CourseId}).{poznamka}";
            // Patient, serie and the log row are saved together — all or nothing.
            await _db.SaveChangesAsync(ct);
            var serieId = novaSerie.SerieID;
            novyPacient = null; // saved — nothing to undo from here on
            novaSerie = null;
            novyKurz = null;

            z.PacientID = pacient.PacientID;
            z.SerieID = serieId;
            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Undo the unsaved additions so the error row can still be saved; the row stays retryable.
            if (novyKurz is not null) _db.Kurzy.Remove(novyKurz);
            if (novaSerie is not null) _db.Serie.Remove(novaSerie);
            if (novyPacient is not null) _db.Pacienti.Remove(novyPacient);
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
            .Select(s => new { s.PacientID, s.Name })
            .ToListAsync(ct);

        var dtos = items.Select(z =>
        {
            var pac = pacienti.FirstOrDefault(p => p.RodneCislo == z.RodneCislo);
            var serieName = ImportParsing.SerieName(z.CourseId);
            var serieExistuje = pac is not null && serie.Any(s => s.PacientID == pac.PacientID && s.Name == serieName);
            return new ImportZaznamDto(
                z.ImportZaznamID, z.Zdroj, z.DavkaID, z.RodneCislo, z.LastName, z.FirstName, z.CourseId,
                z.CtSimDatum, z.Stav, z.Vysledek, z.PrijatoDatumCas, z.ZpracovanoDatumCas, z.ZpracovalKym,
                z.PacientID, z.SerieID, pac is not null, serieExistuje);
        }).ToList();

        return new PagedResult<ImportZaznamDto>(dtos, total, page, pageSize);
    }
}
