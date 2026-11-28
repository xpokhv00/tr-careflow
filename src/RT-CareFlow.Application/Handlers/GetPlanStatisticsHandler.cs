using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetPlanStatisticsHandler : IRequestHandler<GetPlanStatisticsQuery, PlanStatisticsDto>
{
    private readonly IAppDbContext _db;
    public GetPlanStatisticsHandler(IAppDbContext db) => _db = db;

    public async Task<PlanStatisticsDto> Handle(GetPlanStatisticsQuery q, CancellationToken ct)
    {
        var isFyzici = q.Typ.ToLower() != "lekari";
        var targetRole = isFyzici ? UzivatelRole.Fyzik : UzivatelRole.Lekar;

        var serieQ = _db.Serie
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno);

        if (q.Od.HasValue) serieQ = serieQ.Where(s => s.ZahajeniDatum >= q.Od.Value);
        if (q.Do.HasValue) serieQ = serieQ.Where(s => s.ZahajeniDatum <= q.Do.Value);

        var series = await serieQ.ToListAsync(ct);

        // Load active kurzy with technika in a separate query to avoid EF Core filtered-include limitations
        var serieIds = series.Select(s => s.SerieID).ToList();
        var allKurzy = serieIds.Count > 0
            ? await _db.Kurzy
                .Where(k => serieIds.Contains(k.SerieID) && k.Aktivni)
                .Include(k => k.Technika)
                .ToListAsync(ct)
            : new List<Domain.Entities.Kurz>();

        var kurzyBySerie = allKurzy
            .GroupBy(k => k.SerieID)
            .ToDictionary(g => g.Key, g => g.ToList());

        var techniky = (await _db.Techniky
            .Where(t => t.Aktivni)
            .OrderBy(t => t.Name)
            .Select(t => t.Name)
            .ToListAsync(ct))
            .ToList();

        // Map userId → (name, counts per technika)
        var rowMap = new Dictionary<int, (string Name, Dictionary<string, int> Counts)>();

        int GetOrAddUser(int userId, string fullName)
        {
            if (!rowMap.ContainsKey(userId))
                rowMap[userId] = (fullName, techniky.ToDictionary(t => t, _ => 0));
            return userId;
        }

        foreach (var serie in series)
        {
            int? userId = isFyzici
                ? (serie.PlanovaniUzivatelID ?? serie.StazeniUzivatelID)
                : serie.KonturaceUzivatelID;

            if (userId is null) continue;

            var user = isFyzici
                ? (serie.PlanovaniUzivatel ?? serie.StazeniUzivatel)
                : serie.KonturaceUzivatel;

            if (user is null || user.Role != targetRole) continue;

            GetOrAddUser(userId.Value, user.FullName);
            var counts = rowMap[userId.Value].Counts;

            var serieKurzy = kurzyBySerie.TryGetValue(serie.SerieID, out var k) ? k : new List<Domain.Entities.Kurz>();
            var kurzTechniky = serieKurzy
                .Where(kz => kz.Technika != null)
                .Select(kz => kz.Technika!.Name)
                .Distinct()
                .ToList();

            foreach (var t in kurzTechniky)
                if (counts.ContainsKey(t)) counts[t]++;
        }

        // Recalculate with proper Nevyplněno
        var nevyplnenoMap = new Dictionary<int, int>();
        foreach (var serie in series)
        {
            int? userId = isFyzici
                ? (serie.PlanovaniUzivatelID ?? serie.StazeniUzivatelID)
                : serie.KonturaceUzivatelID;
            if (userId is null) continue;
            var user = isFyzici
                ? (serie.PlanovaniUzivatel ?? serie.StazeniUzivatel)
                : serie.KonturaceUzivatel;
            if (user is null || user.Role != targetRole) continue;

            var serieKurzy = kurzyBySerie.TryGetValue(serie.SerieID, out var k) ? k : new List<Domain.Entities.Kurz>();
            var hasKurzy = serieKurzy.Any(kz => kz.Technika != null);
            if (!hasKurzy)
            {
                nevyplnenoMap.TryGetValue(userId.Value, out var n);
                nevyplnenoMap[userId.Value] = n + 1;
            }
        }

        var rowsWithNev = rowMap
            .OrderBy(kv => kv.Value.Name)
            .Select(kv =>
            {
                nevyplnenoMap.TryGetValue(kv.Key, out var nev);
                var total = kv.Value.Counts.Values.Sum() + nev;
                return new PlanStatRow(kv.Value.Name, kv.Value.Counts, nev, total);
            })
            .ToList();

        // Total row
        PlanStatRow? total = null;
        if (rowsWithNev.Count > 0)
        {
            var totalCounts = techniky.ToDictionary(t => t, t => rowsWithNev.Sum(r => r.TechnikyCounts.GetValueOrDefault(t, 0)));
            var totalNev = rowsWithNev.Sum(r => r.Nevyplneno);
            var totalCelkem = rowsWithNev.Sum(r => r.Celkem);
            total = new PlanStatRow("Celkem", totalCounts, totalNev, totalCelkem);
        }

        return new PlanStatisticsDto(techniky, rowsWithNev, total);
    }
}
