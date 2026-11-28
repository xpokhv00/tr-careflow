using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetSerieListHandler : IRequestHandler<GetSerieListQuery, PagedResult<SerieListItemDto>>
{
    private readonly IAppDbContext _db;
    public GetSerieListHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<SerieListItemDto>> Handle(GetSerieListQuery q, CancellationToken ct)
    {
        var query = _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => s.Odstraneno == (q.Odstraneno ?? false));

        if (q.Archivovano.HasValue)
            query = query.Where(s => s.Archivovano == q.Archivovano.Value);
        if (q.PacientId.HasValue)
            query = query.Where(s => s.PacientID == q.PacientId.Value);
        if (q.PlanovaniUzivatelId.HasValue)
            query = query.Where(s => s.PlanovaniUzivatelID == q.PlanovaniUzivatelId.Value);
        if (q.StazeniUzivatelId.HasValue)
            query = query.Where(s => s.StazeniUzivatelID == q.StazeniUzivatelId.Value);
        if (q.KonturaceUzivatelId.HasValue)
            query = query.Where(s => s.KonturaceUzivatelID == q.KonturaceUzivatelId.Value);
        if (q.ZahajeniOd.HasValue)
            query = query.Where(s => s.ZahajeniDatum >= q.ZahajeniOd.Value);
        if (q.ZahajeniDo.HasValue)
            query = query.Where(s => s.ZahajeniDatum <= q.ZahajeniDo.Value);
        if (q.CtSimOd.HasValue)
            query = query.Where(s => s.CtSimDatum >= q.CtSimOd.Value);
        if (q.CtSimDo.HasValue)
            query = query.Where(s => s.CtSimDatum <= q.CtSimDo.Value);
        if (q.ZakresleniOd.HasValue)
            query = query.Where(s => (s.ZakresleniDatum ?? (s.KonturaceDatumCas.HasValue ? DateOnly.FromDateTime(s.KonturaceDatumCas.Value) : null)) >= q.ZakresleniOd.Value);
        if (q.ZakresleniDo.HasValue)
            query = query.Where(s => (s.ZakresleniDatum ?? (s.KonturaceDatumCas.HasValue ? DateOnly.FromDateTime(s.KonturaceDatumCas.Value) : null)) <= q.ZakresleniDo.Value);
        if (q.KPlanovani)
            query = query.Where(s => (s.ZakresleniDatum.HasValue || s.KonturaceDatumCas.HasValue) && s.PlanovaniUzivatelID == null);
        if (q.UrgentOvs)
        {
            // OVS (previous working day before ZahajeniDatum) within [today, today+2], upcoming only.
            // Invert the OVS rule into an equivalent ZahajeniDatum range the DB can filter on.
            var today = DateOnly.FromDateTime(DateTime.Today);
            var firstW = today;
            while (IsWeekend(firstW)) firstW = firstW.AddDays(1);
            var lastW = today.AddDays(2);
            while (IsWeekend(lastW)) lastW = lastW.AddDays(-1);
            var zahajeniOd = firstW.AddDays(1);
            var zahajeniDo = NextWorkingDay(lastW);
            query = query.Where(s => s.ZahajeniDatum >= zahajeniOd && s.ZahajeniDatum <= zahajeniDo);
        }
        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var search = q.Search.ToLower();
            query = query.Where(s =>
                s.Pacient.LastName.ToLower().Contains(search) ||
                s.Pacient.FirstName.ToLower().Contains(search) ||
                s.Pacient.RodneCislo.Contains(search) ||
                s.Name.ToLower().Contains(search));
        }

        query = (q.SortBy?.ToLower(), q.SortDesc) switch
        {
            ("zahajeniDatum", false) => query.OrderBy(s => s.ZahajeniDatum),
            ("zahajeniDatum", true)  => query.OrderByDescending(s => s.ZahajeniDatum),
            ("pacient", false)       => query.OrderBy(s => s.Pacient.LastName),
            ("pacient", true)        => query.OrderByDescending(s => s.Pacient.LastName),
            _                        => query.OrderByDescending(s => s.VytvorenoDatumCas)
        };

        var total = await query.CountAsync(ct);
        var items = await query
            .Skip((q.Page - 1) * q.PageSize)
            .Take(q.PageSize)
            .ToListAsync(ct);

        return new PagedResult<SerieListItemDto>(
            items.Select(SerieMapper.ToListItem).ToList(),
            total, q.Page, q.PageSize);
    }

    private static bool IsWeekend(DateOnly d) =>
        d.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;

    private static DateOnly NextWorkingDay(DateOnly d)
    {
        var next = d.AddDays(1);
        while (IsWeekend(next)) next = next.AddDays(1);
        return next;
    }
}
