using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetKurzListHandler : IRequestHandler<GetKurzListQuery, IReadOnlyList<KurzDto>>
{
    private readonly IAppDbContext _db;
    public GetKurzListHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<KurzDto>> Handle(GetKurzListQuery q, CancellationToken ct)
    {
        var items = await _db.Kurzy
            .Include(k => k.Lokalita).Include(k => k.Technika).Include(k => k.Urychlovac)
            .Where(k => k.SerieID == q.SerieId && k.Aktivni == !q.Archived)
            .ToListAsync(ct);
        return items.Select(KurzMapper.ToDto).ToList();
    }
}

public class GetKurzDetailHandler : IRequestHandler<GetKurzDetailQuery, KurzDto?>
{
    private readonly IAppDbContext _db;
    public GetKurzDetailHandler(IAppDbContext db) => _db = db;

    public async Task<KurzDto?> Handle(GetKurzDetailQuery q, CancellationToken ct)
    {
        var k = await _db.Kurzy
            .Include(x => x.Lokalita).Include(x => x.Technika).Include(x => x.Urychlovac)
            .FirstOrDefaultAsync(x => x.KurzID == q.KurzId, ct);
        return k is null ? null : KurzMapper.ToDto(k);
    }
}

public class CreateKurzHandler : IRequestHandler<CreateKurzCommand, KurzDto>
{
    private readonly IAppDbContext _db;
    public CreateKurzHandler(IAppDbContext db) => _db = db;

    public async Task<KurzDto> Handle(CreateKurzCommand cmd, CancellationToken ct)
    {
        var k = new Kurz
        {
            SerieID = cmd.SerieId, Name = cmd.Name,
            LokalitaID = cmd.LokalitaId, TechnikaID = cmd.TechnikaId, UrychlovacID = cmd.UrychlovacId,
            Naplanovano = cmd.Naplanovano, Overeno = cmd.Overeno, Note = cmd.Note,
            PocetFrakci = cmd.PocetFrakci
        };
        _db.Kurzy.Add(k);
        await _db.SaveChangesAsync(ct);
        var loaded = await _db.Kurzy
            .Include(x => x.Lokalita).Include(x => x.Technika).Include(x => x.Urychlovac)
            .FirstAsync(x => x.KurzID == k.KurzID, ct);
        return KurzMapper.ToDto(loaded);
    }
}

public class UpdateKurzHandler : IRequestHandler<UpdateKurzCommand, KurzDto>
{
    private readonly IAppDbContext _db;
    public UpdateKurzHandler(IAppDbContext db) => _db = db;

    public async Task<KurzDto> Handle(UpdateKurzCommand cmd, CancellationToken ct)
    {
        var k = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        k.Name = cmd.Name; k.LokalitaID = cmd.LokalitaId; k.TechnikaID = cmd.TechnikaId;
        k.UrychlovacID = cmd.UrychlovacId; k.Naplanovano = cmd.Naplanovano;
        k.Overeno = cmd.Overeno; k.Note = cmd.Note; k.PocetFrakci = cmd.PocetFrakci;
        await _db.SaveChangesAsync(ct);
        var loaded = await _db.Kurzy
            .Include(x => x.Lokalita).Include(x => x.Technika).Include(x => x.Urychlovac)
            .FirstAsync(x => x.KurzID == k.KurzID, ct);
        return KurzMapper.ToDto(loaded);
    }
}

public class DeleteKurzHandler : IRequestHandler<DeleteKurzCommand>
{
    private readonly IAppDbContext _db;
    public DeleteKurzHandler(IAppDbContext db) => _db = db;

    public async Task Handle(DeleteKurzCommand cmd, CancellationToken ct)
    {
        var k = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        k.Aktivni = false;
        await _db.SaveChangesAsync(ct);
    }
}

public class RestoreKurzHandler : IRequestHandler<RestoreKurzCommand>
{
    private readonly IAppDbContext _db;
    public RestoreKurzHandler(IAppDbContext db) => _db = db;

    public async Task Handle(RestoreKurzCommand cmd, CancellationToken ct)
    {
        var k = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        k.Aktivni = true;
        await _db.SaveChangesAsync(ct);
    }
}
