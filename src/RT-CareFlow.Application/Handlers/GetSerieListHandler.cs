using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Reads one page of the work list of series.</summary>
public class GetSerieListHandler : IRequestHandler<GetSerieListQuery, PagedResult<SerieListItemDto>>
{
    private const string SortByTreatmentStart = "zahajeniDatum";
    private const string SortByPatient = "pacient";

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetSerieListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetSerieListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Applies the filters and the sort order in the database and returns the requested page.</summary>
    /// <param name="q">The filters, the sort order and the page.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The series of the page and the number of all matching series.</returns>
    public async Task<PagedResult<SerieListItemDto>> Handle(GetSerieListQuery q, CancellationToken ct)
    {
        IQueryable<Serie> query = _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => s.Odstraneno == (q.Odstraneno ?? false));

        if (q.Archivovano.HasValue)
        {
            query = query.Where(s => s.Archivovano == q.Archivovano.Value);
        }

        if (q.PacientId.HasValue)
        {
            query = query.Where(s => s.PacientID == q.PacientId.Value);
        }

        if (q.PlanovaniUzivatelId.HasValue)
        {
            query = query.Where(s => s.PlanovaniUzivatelID == q.PlanovaniUzivatelId.Value);
        }

        if (q.StazeniUzivatelId.HasValue)
        {
            query = query.Where(s => s.StazeniUzivatelID == q.StazeniUzivatelId.Value);
        }

        if (q.KonturaceUzivatelId.HasValue)
        {
            query = query.Where(s => s.KonturaceUzivatelID == q.KonturaceUzivatelId.Value);
        }

        if (q.ZahajeniOd.HasValue)
        {
            query = query.Where(s => s.ZahajeniDatum >= q.ZahajeniOd.Value);
        }

        if (q.ZahajeniDo.HasValue)
        {
            query = query.Where(s => s.ZahajeniDatum <= q.ZahajeniDo.Value);
        }

        if (q.CtSimOd.HasValue)
        {
            query = query.Where(s => s.CtSimDatum >= q.CtSimOd.Value);
        }

        if (q.CtSimDo.HasValue)
        {
            query = query.Where(s => s.CtSimDatum <= q.CtSimDo.Value);
        }

        // The drawing date falls back to the day of the contouring, like Serie.EffectiveZakresleniDatum;
        // the expression is repeated here because the computed property cannot be translated to SQL.
        if (q.ZakresleniOd.HasValue)
        {
            query = query.Where(s =>
                (s.ZakresleniDatum ?? (s.KonturaceDatumCas.HasValue ? DateOnly.FromDateTime(s.KonturaceDatumCas.Value) : null))
                >= q.ZakresleniOd.Value);
        }

        if (q.ZakresleniDo.HasValue)
        {
            query = query.Where(s =>
                (s.ZakresleniDatum ?? (s.KonturaceDatumCas.HasValue ? DateOnly.FromDateTime(s.KonturaceDatumCas.Value) : null))
                <= q.ZakresleniDo.Value);
        }

        if (q.KPlanovani)
        {
            query = query.Where(s => (s.ZakresleniDatum.HasValue || s.KonturaceDatumCas.HasValue) && s.PlanovaniUzivatelID == null);
        }

        if (q.UrgentOvs)
        {
            // OVS (previous working day before ZahajeniDatum) within [today, today+2], upcoming only.
            // Invert the OVS rule into an equivalent ZahajeniDatum range the DB can filter on.
            DateOnly today = DateOnly.FromDateTime(DateTime.Today);
            DateOnly firstWorkingDay = today;
            while (IsWeekend(firstWorkingDay))
            {
                firstWorkingDay = firstWorkingDay.AddDays(1);
            }

            DateOnly lastWorkingDay = today.AddDays(2);
            while (IsWeekend(lastWorkingDay))
            {
                lastWorkingDay = lastWorkingDay.AddDays(-1);
            }

            DateOnly startFrom = firstWorkingDay.AddDays(1);
            DateOnly startTo = NextWorkingDay(lastWorkingDay);
            query = query.Where(s => s.ZahajeniDatum >= startFrom && s.ZahajeniDatum <= startTo);
        }

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            // The lambda below is translated to SQL, so it has to stay free of StringComparison overloads.
            string search = q.Search.ToLowerInvariant();
            query = query.Where(s =>
                s.Pacient.LastName.ToLower().Contains(search) ||
                s.Pacient.FirstName.ToLower().Contains(search) ||
                s.Pacient.RodneCislo.Contains(search) ||
                s.Name.ToLower().Contains(search));
        }

        query = ApplySorting(query, q.SortBy, q.SortDesc);

        (int page, int pageSize) = Paging.Normalize(q.Page, q.PageSize);
        int total = await query.CountAsync(ct);
        List<Serie> items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<SerieListItemDto>(
            items.Select(SerieMapper.ToListItem).ToList(),
            total, page, pageSize);
    }

    private static IQueryable<Serie> ApplySorting(IQueryable<Serie> query, string? sortBy, bool descending)
    {
        if (string.Equals(sortBy, SortByTreatmentStart, StringComparison.OrdinalIgnoreCase))
        {
            return descending ? query.OrderByDescending(s => s.ZahajeniDatum) : query.OrderBy(s => s.ZahajeniDatum);
        }

        if (string.Equals(sortBy, SortByPatient, StringComparison.OrdinalIgnoreCase))
        {
            return descending ? query.OrderByDescending(s => s.Pacient.LastName) : query.OrderBy(s => s.Pacient.LastName);
        }

        return query.OrderByDescending(s => s.VytvorenoDatumCas);
    }

    private static bool IsWeekend(DateOnly date) =>
        date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;

    private static DateOnly NextWorkingDay(DateOnly date)
    {
        DateOnly next = date.AddDays(1);
        while (IsWeekend(next))
        {
            next = next.AddDays(1);
        }

        return next;
    }
}
