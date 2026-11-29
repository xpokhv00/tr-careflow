using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetArchivHandler : IRequestHandler<GetArchivQuery, IReadOnlyList<ArchivSerieDto>>
{
    private readonly IAppDbContext _db;
    public GetArchivHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<ArchivSerieDto>> Handle(GetArchivQuery q, CancellationToken ct)
    {
        var serie = await _db.Serie.AsNoTracking()
            .Where(s => s.Archivovano && !s.Odstraneno)
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Include(s => s.Kurzy.Where(k => k.Aktivni)).ThenInclude(k => k.Lokalita)
            .Include(s => s.Kurzy.Where(k => k.Aktivni)).ThenInclude(k => k.Technika)
            .Include(s => s.Kurzy.Where(k => k.Aktivni)).ThenInclude(k => k.Urychlovac)
            .OrderByDescending(s => s.ZahajeniDatum).ThenBy(s => s.Pacient.LastName)
            .ToListAsync(ct);

        return serie.Select(s => new ArchivSerieDto(
            s.SerieID, s.PacientID, s.Pacient.RodneCislo, s.Pacient.LastName, s.Pacient.FirstName, s.Name,
            s.StazeniUzivatel?.FullName, s.StazenoDatumCas,
            s.KonturaceUzivatel?.FullName, s.KonturaceDatumCas,
            s.CtSimDatum, s.ZahajeniDatum, s.EffectiveZakresleniDatum,
            s.PlanovaniUzivatel?.FullName, s.PlanovaniDatumCas,
            s.Note,
            s.ZmenenoDatumCas,
            s.Kurzy.OrderBy(k => k.Name).Select(k => new ArchivKurzDto(
                k.KurzID, k.Name, k.Lokalita?.Name, k.Technika?.Name, k.Urychlovac?.Name, k.UrychlovacID,
                k.Naplanovano, k.Overeno, k.PocetFrakci, k.Note)).ToList()
        )).ToList();
    }
}
