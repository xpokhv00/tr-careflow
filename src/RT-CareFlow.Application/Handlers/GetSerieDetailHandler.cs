using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Reads one series with everything the detail page shows.</summary>
public class GetSerieDetailHandler : IRequestHandler<GetSerieDetailQuery, SerieDetailDto?>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetSerieDetailHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetSerieDetailHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Loads the series with its patient, workflow workers and active courses.</summary>
    /// <param name="q">The query with the identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The detail of the series, or <c>null</c> when it does not exist.</returns>
    public async Task<SerieDetailDto?> Handle(GetSerieDetailQuery q, CancellationToken ct)
    {
        Serie? series = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Include(s => s.ZahajeniUzivatel)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Lokalita)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Technika)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Urychlovac)
            .FirstOrDefaultAsync(s => s.SerieID == q.SerieId, ct);

        return series is null ? null : SerieMapper.ToDetail(series);
    }
}
