using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Computes the workload statistics of the department.</summary>
public class GetStatisticsHandler : IRequestHandler<GetStatisticsQuery, StatisticsDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetStatisticsHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetStatisticsHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Counts the active courses per accelerator and per location, and the series per physicist and per
    /// doctor. Deleted series and their courses are left out.
    /// </summary>
    /// <param name="q">The treatment start period of the counted series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The four statistics, each ordered from the highest count.</returns>
    public async Task<StatisticsDto> Handle(GetStatisticsQuery q, CancellationToken ct)
    {
        // Accelerators and locations: counted by the number of active courses (the courses carry these fields).
        IQueryable<Kurz> coursesQuery = _db.Kurzy.Where(k => k.Aktivni && !k.Serie.Odstraneno);
        if (q.ZahajeniOd.HasValue)
        {
            coursesQuery = coursesQuery.Where(k => k.Serie.ZahajeniDatum >= q.ZahajeniOd.Value);
        }

        if (q.ZahajeniDo.HasValue)
        {
            coursesQuery = coursesQuery.Where(k => k.Serie.ZahajeniDatum <= q.ZahajeniDo.Value);
        }

        List<StatItem> accelerators = (await coursesQuery
            .Where(k => k.UrychlovacID != null)
            .GroupBy(k => k.Urychlovac!.Name)
            .Select(g => new StatItem(g.Key, g.Count()))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Count)
            .ToList();

        List<StatItem> locations = (await coursesQuery
            .Where(k => k.LokalitaID != null)
            .GroupBy(k => k.Lokalita!.Name)
            .Select(g => new StatItem(g.Key, g.Count()))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Count)
            .ToList();

        // Physicists and doctors: counted by the number of distinct series they worked on.
        IQueryable<Serie> seriesQuery = _db.Serie.Where(s => !s.Odstraneno);
        if (q.ZahajeniOd.HasValue)
        {
            seriesQuery = seriesQuery.Where(s => s.ZahajeniDatum >= q.ZahajeniOd.Value);
        }

        if (q.ZahajeniDo.HasValue)
        {
            seriesQuery = seriesQuery.Where(s => s.ZahajeniDatum <= q.ZahajeniDo.Value);
        }

        var seriesRows = await seriesQuery
            .Select(s => new { s.SerieID, s.StazeniUzivatelID, s.KonturaceUzivatelID, s.PlanovaniUzivatelID })
            .ToListAsync(ct);

        var users = await _db.Uzivatele
            .Select(u => new { u.UzivatelID, u.Role, u.LastName, u.FirstName })
            .ToListAsync(ct);
        Dictionary<int, string> nameById = users.ToDictionary(u => u.UzivatelID, u => $"{u.LastName} {u.FirstName}");
        Dictionary<int, UzivatelRole> roleById = users.ToDictionary(u => u.UzivatelID, u => u.Role);

        var seriesByPhysicist = new Dictionary<int, HashSet<int>>();
        var seriesByDoctor = new Dictionary<int, HashSet<int>>();

        static void Track(Dictionary<int, HashSet<int>> map, int? userId, int seriesId)
        {
            if (userId is not int id)
            {
                return;
            }

            if (!map.TryGetValue(id, out HashSet<int>? set))
            {
                map[id] = set = [];
            }

            set.Add(seriesId);
        }

        foreach (var row in seriesRows)
        {
            Track(seriesByPhysicist, row.StazeniUzivatelID, row.SerieID);
            Track(seriesByPhysicist, row.PlanovaniUzivatelID, row.SerieID);
            Track(seriesByDoctor, row.KonturaceUzivatelID, row.SerieID);
        }

        List<StatItem> physicists = seriesByPhysicist
            .Where(pair => roleById.TryGetValue(pair.Key, out UzivatelRole role) && role == UzivatelRole.Fyzik)
            .Select(pair => new StatItem(nameById.GetValueOrDefault(pair.Key, $"#{pair.Key}"), pair.Value.Count))
            .OrderByDescending(x => x.Count)
            .ToList();

        List<StatItem> doctors = seriesByDoctor
            .Where(pair => roleById.TryGetValue(pair.Key, out UzivatelRole role) && role == UzivatelRole.Lekar)
            .Select(pair => new StatItem(nameById.GetValueOrDefault(pair.Key, $"#{pair.Key}"), pair.Value.Count))
            .OrderByDescending(x => x.Count)
            .ToList();

        return new StatisticsDto(accelerators, locations, physicists, doctors);
    }
}
