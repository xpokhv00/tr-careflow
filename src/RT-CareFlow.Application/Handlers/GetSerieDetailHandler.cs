using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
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

        if (serie is null) return null;

        // Imports that created this serie or added a course to it.
        var importy = await _db.ImportZaznamy.AsNoTracking()
            .Where(z => z.SerieID == serie.SerieID)
            .OrderBy(z => z.ZpracovanoDatumCas)
            .ToListAsync(ct);

        var jmeno = await UzivatelNames.ResolverAsync(_db,
            importy.Select(z => z.ZpracovalKym).Append(serie.VytvorenoKym).Append(serie.ZmenenoKym), ct);

        var dto = SerieMapper.ToDetail(serie);
        return dto with
        {
            VytvorenoKym = jmeno(dto.VytvorenoKym) ?? dto.VytvorenoKym,
            ZmenenoKym = jmeno(dto.ZmenenoKym),
            Importy = importy.Select(z => new SerieImportDto(
                z.ImportZaznamID, z.Zdroj, z.DavkaID, z.CourseId, z.Stav, z.Vysledek,
                z.PrijatoDatumCas, z.ZpracovanoDatumCas, jmeno(z.ZpracovalKym))).ToList()
        };
    }
}
