using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetSerieDetailHandler : IRequestHandler<GetSerieDetailQuery, SerieDetailDto?>
{
    private readonly IAppDbContext _db;
    public GetSerieDetailHandler(IAppDbContext db) => _db = db;

    public async Task<SerieDetailDto?> Handle(GetSerieDetailQuery q, CancellationToken ct)
    {
        var serie = await _db.Serie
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

        return serie is null ? null : SerieMapper.ToDetail(serie);
    }
}
