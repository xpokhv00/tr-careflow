using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetStatisticsHandler : IRequestHandler<GetStatisticsQuery, StatisticsDto>
{
    private readonly IAppDbContext _db;
    public GetStatisticsHandler(IAppDbContext db) => _db = db;

    public async Task<StatisticsDto> Handle(GetStatisticsQuery q, CancellationToken ct)
    {
        // Přístroje & Lokality: counted by number of active kurzy (courses carry these fields).
        var kurzyQ = _db.Kurzy.Where(k => k.Aktivni && !k.Serie.Odstraneno);
        if (q.ZahajeniOd.HasValue) kurzyQ = kurzyQ.Where(k => k.Serie.ZahajeniDatum >= q.ZahajeniOd.Value);
        if (q.ZahajeniDo.HasValue) kurzyQ = kurzyQ.Where(k => k.Serie.ZahajeniDatum <= q.ZahajeniDo.Value);

        var pristroje = (await kurzyQ
            .Where(k => k.UrychlovacID != null)
            .GroupBy(k => k.Urychlovac!.Name)
            .Select(g => new StatItem(g.Key, g.Count()))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Count)
            .ToList();

        var lokality = (await kurzyQ
            .Where(k => k.LokalitaID != null)
            .GroupBy(k => k.Lokalita!.Name)
            .Select(g => new StatItem(g.Key, g.Count()))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Count)
            .ToList();

        // Fyzici & Lékaři: counted by number of distinct série they worked on.
        var serieQ = _db.Serie.Where(s => !s.Odstraneno);
        if (q.ZahajeniOd.HasValue) serieQ = serieQ.Where(s => s.ZahajeniDatum >= q.ZahajeniOd.Value);
        if (q.ZahajeniDo.HasValue) serieQ = serieQ.Where(s => s.ZahajeniDatum <= q.ZahajeniDo.Value);

        var serieRows = await serieQ
            .Select(s => new { s.SerieID, s.StazeniUzivatelID, s.KonturaceUzivatelID, s.PlanovaniUzivatelID })
            .ToListAsync(ct);

        var users = await _db.Uzivatele
            .Select(u => new { u.UzivatelID, u.Role, u.LastName, u.FirstName })
            .ToListAsync(ct);
        var nameById = users.ToDictionary(u => u.UzivatelID, u => $"{u.LastName} {u.FirstName}");
        var roleById = users.ToDictionary(u => u.UzivatelID, u => u.Role);

        var fyzikSerie = new Dictionary<int, HashSet<int>>();
        var lekarSerie = new Dictionary<int, HashSet<int>>();

        void Track(Dictionary<int, HashSet<int>> map, int? userId, int serieId)
        {
            if (userId is not int id) return;
            if (!map.TryGetValue(id, out var set)) map[id] = set = new HashSet<int>();
            set.Add(serieId);
        }

        foreach (var r in serieRows)
        {
            Track(fyzikSerie, r.StazeniUzivatelID, r.SerieID);
            Track(fyzikSerie, r.PlanovaniUzivatelID, r.SerieID);
            Track(lekarSerie, r.KonturaceUzivatelID, r.SerieID);
        }

        var fyzici = fyzikSerie
            .Where(kv => roleById.TryGetValue(kv.Key, out var role) && role == UzivatelRole.Fyzik)
            .Select(kv => new StatItem(nameById.GetValueOrDefault(kv.Key, $"#{kv.Key}"), kv.Value.Count))
            .OrderByDescending(x => x.Count)
            .ToList();

        var lekari = lekarSerie
            .Where(kv => roleById.TryGetValue(kv.Key, out var role) && role == UzivatelRole.Lekar)
            .Select(kv => new StatItem(nameById.GetValueOrDefault(kv.Key, $"#{kv.Key}"), kv.Value.Count))
            .OrderByDescending(x => x.Count)
            .ToList();

        return new StatisticsDto(pristroje, lokality, fyzici, lekari);
    }
}
