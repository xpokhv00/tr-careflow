using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>
/// "When can this patient start, and on which machine?" — computed from the ARIA appointment feed (LuAktivita,
/// the same data as the LU dashboard) plus RT-CareFlow courses that ARIA does not know yet.
/// <list type="bullet">
/// <item>A course is one fraction every working day on one machine (true for 99 % of courses in the data).</item>
/// <item>Course length = typical number of fractions for the treatment type, learned from completed courses in the
///   data (ordinary, stereotaxy, children) — or given explicitly.</item>
/// <item>Expected load of a day = max(already booked in ARIA, usual daily average): far ahead ARIA knows only patients
///   already in treatment, new ones will fill the machine up to its usual level.</item>
/// <item>Capacity = the most patients the machine treated in one past day (no official number is known).</item>
/// <item>Earliest start = first working day from which every day of the course still has a free place.</item>
/// <item>Capabilities are learned from the data: stereotaxy (SBRT/STX), children (RT DETI), TBI.</item>
/// </list>
/// </summary>
public class GetPristrojeDoporuceniHandler : IRequestHandler<GetPristrojeDoporuceniQuery, PristrojeDoporuceniDto>
{
    private static readonly TimeZoneInfo Prague = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");
    private const int HistorieDni = 20;       // past working days for the usual average
    private const int HorizontDni = 80;       // how far ahead (working days) to search for a start
    private const int MaxDnyGraf = 45;        // days shown in the chart
    private const string Stereotaxe = "Stereotaxe";
    private const string Deti = "Děti";
    private const string Tbi = "TBI";

    // Fallbacks when the data has too few completed courses (medians from the teacher's export).
    private static readonly Dictionary<string, int> VychoziFrakce = new() { ["standard"] = 18, [Stereotaxe] = 3, [Deti] = 15 };

    private readonly IAppDbContext _db;
    public GetPristrojeDoporuceniHandler(IAppDbContext db) => _db = db;

    public async Task<PristrojeDoporuceniDto> Handle(GetPristrojeDoporuceniQuery q, CancellationToken ct)
    {
        var dnes = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Prague));

        // --- The patient / course we recommend for (optional) -------------------------------------
        var serie = q.SerieId is { } sid
            ? await _db.Serie.AsNoTracking().Include(s => s.Pacient).FirstOrDefaultAsync(s => s.SerieID == sid, ct)
            : null;

        var od = NextWorkingDay(q.Od ?? (serie?.ZahajeniDatum is { } z && z > dnes ? z : dnes));

        var technikyNazvy = new List<string>();
        if (q.TechnikaId is { } tid)
        {
            var t = await _db.Techniky.AsNoTracking().Where(x => x.TechnikaID == tid).Select(x => x.Name).FirstOrDefaultAsync(ct);
            if (t is not null) technikyNazvy.Add(t);
        }
        else if (serie is not null)
        {
            technikyNazvy = await _db.Kurzy.AsNoTracking()
                .Where(k => k.SerieID == serie.SerieID && k.Aktivni && k.Technika != null)
                .Select(k => k.Technika!.Name).Distinct().ToListAsync(ct);
        }

        var pozadavky = new List<string>();
        var potrebuje = new HashSet<string>();
        string? upozorneni = null;
        var brachy = false;
        foreach (var t in technikyNazvy.Select(x => x.Trim().ToUpperInvariant()))
        {
            if (t is "SBRT" or "SRS" or "SRT") { potrebuje.Add(Stereotaxe); pozadavky.Add($"Stereotaxe ({t})"); }
            else if (t == "TBI") { potrebuje.Add(Tbi); pozadavky.Add("Celotělové ozáření (TBI)"); }
            else if (t == "BRT")
            {
                brachy = true;
                upozorneni = "Brachyterapie (BRT) se neprovádí na lineárních urychlovačích LU1–LU5 — zvolte afterloadingový přístroj.";
            }
        }
        if (serie is not null && VekZRodnehoCisla(serie.Pacient.RodneCislo, od) is { } vek && vek < 18)
        {
            potrebuje.Add(Deti);
            pozadavky.Add($"Dětský pacient ({vek} let)");
        }

        // --- ARIA feed data ---------------------------------------------------------------------
        var odUtc = TimeZoneInfo.ConvertTimeToUtc(od.AddDays(-200).ToDateTime(TimeOnly.MinValue), Prague);
        var radky = (await _db.LuAktivity.AsNoTracking()
                .Where(a => a.IsAriaFeedAppointment && a.AppointmentDateTime >= odUtc)
                .Select(a => new { a.AppointmentDateTime, a.ActivityName, a.DimPatientID, a.MachineId })
                .ToListAsync(ct))
            .Select(a => new Radek(
                DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(a.AppointmentDateTime, DateTimeKind.Utc), Prague)),
                a.ActivityName, a.DimPatientID, a.MachineId))
            .ToList();

        var lecba = radky.Where(r => LuActivityCatalog.IsTreatment(r.Aktivita)).ToList();
        var dnySDaty = lecba.Select(r => r.Den).ToHashSet();
        DateOnly? dataDo = dnySDaty.Count > 0 ? dnySDaty.Max() : null;

        if (dnySDaty.Count == 0)
            upozorneni ??= "Chybí data z ARIA o rozpisu přístrojů — termín nelze spočítat. Načtěte data (POST /public/v1/lu-aktivity).";

        // History = days that already happened (before today). Average over the last N; capacity over all.
        var minule = dnySDaty.Where(d => d < dnes).ToList();
        if (minule.Count == 0) minule = dnySDaty.ToList();
        var historie = minule.OrderByDescending(d => d).Take(HistorieDni).ToList();
        var historieSet = historie.ToHashSet();

        // --- Course length -----------------------------------------------------------------------
        var kategorie = potrebuje.Contains(Stereotaxe) ? Stereotaxe : potrebuje.Contains(Deti) ? Deti : "standard";
        // Prescribed by the doctor on the serie's course(s) — takes precedence over the typical value from data.
        int? predepsano = serie is null ? null : await _db.Kurzy.AsNoTracking()
            .Where(k => k.SerieID == serie.SerieID && k.Aktivni && k.PocetFrakci != null)
            .MaxAsync(k => k.PocetFrakci, ct);

        int pocetFrakci;
        string zdroj;
        if (q.PocetFrakci is { } pf and > 0)
        {
            pocetFrakci = Math.Min(pf, HorizontDni);
            zdroj = "zadáno lékařem";
        }
        else if (predepsano is { } pk and > 0)
        {
            pocetFrakci = Math.Min(pk, HorizontDni);
            zdroj = "podle předpisu v kurzu";
        }
        else
        {
            var (median, pocet) = TypickyPocetFrakci(lecba, kategorie);
            var nazev = kategorie switch { Stereotaxe => "stereotaxi", Deti => "děti", _ => "běžnou léčbu" };
            if (pocet >= 10)
            {
                pocetFrakci = median;
                zdroj = $"odhad — lékař zatím nezadal; typický počet pro {nazev} podle dat ARIA (medián z {pocet} ukončených kurzů)";
            }
            else
            {
                pocetFrakci = VychoziFrakce[kategorie];
                zdroj = $"odhad — lékař zatím nezadal; výchozí hodnota pro {nazev} (v datech je málo ukončených kurzů)";
            }
        }

        // --- Codebook machines and RT-CareFlow courses that ARIA does not know yet --------------
        var horizont = WorkingDays(od, HorizontDni).ToList();
        var horizontDo = horizont[^1];

        var urychlovace = await _db.Urychlovace.AsNoTracking()
            .Select(u => new { u.UrychlovacID, u.Name, u.ExternalID, u.Aktivni }).ToListAsync(ct);

        var planovane = await _db.Kurzy.AsNoTracking()
            .Where(k => k.Aktivni && k.UrychlovacID != null
                && !k.Serie.Odstraneno && !k.Serie.Archivovano
                && k.Serie.ZahajeniDatum >= od && k.Serie.ZahajeniDatum <= horizontDo
                && (serie == null || k.SerieID != serie.SerieID))
            .Select(k => new { k.UrychlovacID, Start = k.Serie.ZahajeniDatum!.Value })
            .ToListAsync(ct);

        // --- Per machine ---------------------------------------------------------------------------
        var pracovni = new List<(PristrojVytizeniDto Dto, Func<DateOnly, PristrojDenDto> Den)>();
        foreach (var kratky in LuActivityCatalog.DefaultMachineNames)
        {
            var defaultExternalId = $"TrueBeam_{kratky}";
            var u = urychlovace.Where(x =>
                    string.Equals(x.Name, kratky, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(x.ExternalID, defaultExternalId, StringComparison.OrdinalIgnoreCase))
                .OrderByDescending(x => x.Aktivni)
                .ThenByDescending(x => string.Equals(x.Name, kratky, StringComparison.OrdinalIgnoreCase))
                .FirstOrDefault();
            var machineId = string.IsNullOrWhiteSpace(u?.ExternalID) ? defaultExternalId : u.ExternalID;

            var mojeRadky = radky.Where(r => string.Equals(r.Stroj, machineId, StringComparison.OrdinalIgnoreCase)).ToList();
            var denne = lecba.Where(r => string.Equals(r.Stroj, machineId, StringComparison.OrdinalIgnoreCase))
                .GroupBy(r => r.Den).ToDictionary(g => g.Key, g => g.Select(r => r.Pacient).Distinct().Count());

            var schopnosti = new List<string>();
            if (mojeRadky.Any(r => LuActivityCatalog.IsStereotactic(r.Aktivita))) schopnosti.Add(Stereotaxe);
            if (mojeRadky.Any(r => LuActivityCatalog.IsPediatric(r.Aktivita))) schopnosti.Add(Deti);
            if (mojeRadky.Any(r => r.Aktivita == "90_TBI")) schopnosti.Add(Tbi);

            var minuleDny = minule.Where(denne.ContainsKey).ToList();
            int? kapacita = minuleDny.Count > 0 ? minuleDny.Max(d => denne[d]) : denne.Count > 0 ? denne.Values.Max() : null;
            double? prumerHist = historie.Count > 0 ? historie.Average(d => (double)denne.GetValueOrDefault(d)) : null;
            var obvykle = (int)Math.Round(prumerHist ?? 0);
            var plan = planovane.Where(p => u is not null && p.UrychlovacID == u.UrychlovacID).ToList();

            PristrojDenDto Den(DateOnly d)
            {
                var rez = denne.GetValueOrDefault(d);
                return new PristrojDenDto(d, Math.Max(rez, obvykle) + plan.Count(p => p.Start <= d), rez, rez < obvykle);
            }

            // Earliest start: first day from which every one of the course's working days has a free place.
            DateOnly? start = null; int? cekani = null, volnaMin = null, procent = null;
            if (kapacita is > 0)
            {
                var zatez = horizont.Select(d => Den(d).Pacientu).ToArray();
                for (var i = 0; i + pocetFrakci <= horizont.Count; i++)
                {
                    var kurz = zatez.Skip(i).Take(pocetFrakci).ToArray();
                    if (kurz.All(p => p + 1 <= kapacita.Value))
                    {
                        start = horizont[i];
                        cekani = i;
                        volnaMin = kapacita.Value - kurz.Max();
                        procent = (int)Math.Round(100 * kurz.Average() / kapacita.Value);
                        break;
                    }
                }
            }

            var hist = mojeRadky.Where(r => historieSet.Contains(r.Den)).ToList();
            int Pocet(Func<string?, bool> f) => hist.Where(r => f(r.Aktivita)).Select(r => r.Pacient).Distinct().Count();
            var skladba = new Dictionary<string, int>
            {
                ["Ozařovaní"] = Pocet(LuActivityCatalog.IsTreatment),
                ["Nové starty"] = Pocet(LuActivityCatalog.IsNewSetup),
                ["Stereotaxe"] = Pocet(LuActivityCatalog.IsStereotactic),
                ["Děti"] = Pocet(LuActivityCatalog.IsPediatric),
                ["Přerušení"] = Pocet(a => a == LuActivityCatalog.PatientOnBreak),
            };

            // Suitability for this patient.
            var chybi = potrebuje.Where(p => !schopnosti.Contains(p)).ToList();
            var vhodny = true;
            string duvod;
            if (u is { Aktivni: false }) { vhodny = false; duvod = "Přístroj je v číselníku neaktivní"; }
            else if (brachy) { vhodny = false; duvod = "Brachyterapie se na LU neprovádí"; }
            else if (chybi.Count > 0)
            {
                vhodny = false;
                duvod = "Neprovádí: " + string.Join(", ", chybi.Select(c => c switch
                {
                    Stereotaxe => "stereotaxi", Deti => "ozařování dětí", Tbi => "TBI", _ => c
                }));
            }
            else if (kapacita is null) duvod = "Bez dat o vytížení";
            else if (start is null) duvod = $"V příštích {HorizontDni} pracovních dnech není volno na celý kurz";
            else duvod = cekani == 0
                ? $"Může začít hned {start:d.M.}, nejméně {volnaMin} volných míst/den"
                : $"Nejdříve od {start:d.M.} (čekání {cekani} prac. dní)";

            pracovni.Add((new PristrojVytizeniDto(
                u?.UrychlovacID, kratky, machineId, vhodny, false, duvod,
                start, cekani, volnaMin, procent,
                kapacita, prumerHist is null ? null : Math.Round(prumerHist.Value, 1),
                schopnosti, skladba, plan.Count, []), Den));
        }

        // --- Recommendation: suitable machine with the earliest start, then most free places ------
        var kandidati = pracovni.Where(p => p.Dto.Vhodny && p.Dto.NejblizsiStart is not null).ToList();
        var nejlepsi = kandidati
            .OrderBy(p => p.Dto.CekaniPracDni).ThenByDescending(p => p.Dto.VolnaMistaMin).ThenBy(p => p.Dto.VytizeniProcent)
            .Select(p => p.Dto).FirstOrDefault();

        if (nejlepsi is not null)
        {
            var jediny = kandidati.Count == 1 && potrebuje.Count > 0 ? $"Jediný vhodný přístroj ({string.Join(", ", pozadavky)}). " : "";
            var duvod = nejlepsi.CekaniPracDni == 0
                ? $"{jediny}Může začít hned {nejlepsi.NejblizsiStart:d.M.yyyy} — volno na všech {pocetFrakci} frakcí, nejméně {nejlepsi.VolnaMistaMin} volných míst/den"
                : $"{jediny}Nejdřívější možný začátek {nejlepsi.NejblizsiStart:d.M.yyyy} (čekání {nejlepsi.CekaniPracDni} prac. dní)";
            if (nejlepsi.CekaniPracDni > 0)
                upozorneni ??= $"Od {od:d.M.yyyy} není na žádném vhodném přístroji volno na celý kurz ({pocetFrakci} frakcí). " +
                               $"Nejdřív lze začít {nejlepsi.NejblizsiStart:d.M.yyyy} na {nejlepsi.Nazev}.";
            pracovni = pracovni.Select(p => p.Dto == nejlepsi ? (p.Dto with { Doporuceno = true, Duvod = duvod }, p.Den) : p).ToList();
        }
        else if (potrebuje.Count > 0 && upozorneni is null)
            upozorneni = pracovni.Any(p => p.Dto.Vhodny)
                ? $"Na vhodných přístrojích není v příštích {HorizontDni} pracovních dnech volno na celý kurz."
                : $"Žádný přístroj v datech neprovádí: {string.Join(", ", pozadavky)}.";

        // Chart: the same days for all machines, long enough to show the latest suitable start plus the course.
        var nejpozdeji = pracovni.Where(p => p.Dto.Vhodny && p.Dto.CekaniPracDni is not null).Select(p => p.Dto.CekaniPracDni!.Value).DefaultIfEmpty(0).Max();
        var grafDny = horizont.Take(Math.Clamp(nejpozdeji + pocetFrakci, Math.Min(pocetFrakci, MaxDnyGraf), MaxDnyGraf)).ToList();

        var serazene = pracovni
            .Select(p => p.Dto with { Dny = grafDny.Select(p.Den).ToList() })
            .OrderByDescending(v => v.Doporuceno).ThenByDescending(v => v.Vhodny)
            .ThenBy(v => v.CekaniPracDni ?? int.MaxValue).ThenByDescending(v => v.VolnaMistaMin ?? -1)
            .ToList();

        return new PristrojeDoporuceniDto(od, pocetFrakci, zdroj, pozadavky, upozorneni, dataDo, serazene);
    }

    private sealed record Radek(DateOnly Den, string? Aktivita, int Pacient, string? Stroj);

    /// <summary>
    /// Median number of treatment days of courses fully inside the data (new start present, not touching the data
    /// edges), for the given category: Stereotaxe (any SBRT/STX), Děti (RT DETI) or "standard" (the rest).
    /// </summary>
    private static (int Median, int Pocet) TypickyPocetFrakci(List<Radek> lecba, string kategorie)
    {
        if (lecba.Count == 0) return (0, 0);
        var prvni = lecba.Min(r => r.Den);
        var posledni = lecba.Max(r => r.Den);

        var delky = lecba.GroupBy(r => r.Pacient)
            .Select(g => new
            {
                Dny = g.Select(r => r.Den).Distinct().OrderBy(d => d).ToList(),
                Aktivity = g.Select(r => r.Aktivita).ToHashSet()
            })
            .Where(k => k.Aktivity.Any(LuActivityCatalog.IsNewSetup) && k.Dny[0] > prvni && k.Dny[^1] < posledni)
            .Where(k => kategorie switch
            {
                Stereotaxe => k.Aktivity.Any(LuActivityCatalog.IsStereotactic),
                Deti => !k.Aktivity.Any(LuActivityCatalog.IsStereotactic) && k.Aktivity.Any(LuActivityCatalog.IsPediatric),
                _ => !k.Aktivity.Any(LuActivityCatalog.IsStereotactic) && !k.Aktivity.Any(LuActivityCatalog.IsPediatric)
            })
            .Select(k => k.Dny.Count)
            .OrderBy(n => n)
            .ToList();

        return delky.Count == 0 ? (0, 0) : (delky[delky.Count / 2], delky.Count);
    }

    private static DateOnly NextWorkingDay(DateOnly d)
    {
        while (d.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) d = d.AddDays(1);
        return d;
    }

    private static IEnumerable<DateOnly> WorkingDays(DateOnly od, int pocet)
    {
        var d = od;
        for (var n = 0; n < pocet; d = d.AddDays(1))
        {
            if (d.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
            n++;
            yield return d;
        }
    }

    /// <summary>
    /// Age from a Czech birth number (rodné číslo): YYMMDD…, women have month +50, numbers since 2004 may add +20.
    /// 10-digit numbers are issued since 1954, so YY &lt; 54 means 20YY.
    /// </summary>
    internal static int? VekZRodnehoCisla(string rc, DateOnly k)
    {
        if (rc.Length != 10 || !rc.All(char.IsDigit)) return null;
        var yy = int.Parse(rc[..2]);
        var mm = int.Parse(rc[2..4]);
        var dd = int.Parse(rc[4..6]);
        if (mm > 70) mm -= 70; else if (mm > 50) mm -= 50; else if (mm > 20) mm -= 20;
        var rok = yy < 54 ? 2000 + yy : 1900 + yy;
        if (mm is < 1 or > 12 || dd < 1 || dd > DateTime.DaysInMonth(rok, mm)) return null;
        var narozen = new DateOnly(rok, mm, dd);
        var vek = k.Year - narozen.Year;
        if (k < narozen.AddYears(vek)) vek--;
        return vek >= 0 ? vek : null;
    }
}
