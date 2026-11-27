using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetUzivatelListHandler : IRequestHandler<GetUzivatelListQuery, IReadOnlyList<UzivatelDto>>
{
    private readonly IAppDbContext _db;
    public GetUzivatelListHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<UzivatelDto>> Handle(GetUzivatelListQuery q, CancellationToken ct)
    {
        var query = _db.Uzivatele.AsQueryable();
        if (q.Role.HasValue) query = query.Where(u => u.Role == q.Role.Value);
        if (q.Aktivni.HasValue) query = query.Where(u => u.Aktivni == q.Aktivni.Value);
        var items = await query.OrderBy(u => u.LastName).ThenBy(u => u.FirstName).ToListAsync(ct);
        return items.Select(u => new UzivatelDto(u.UzivatelID, u.ExternalID, u.LastName, u.FirstName, u.FullName, u.Role, u.Aktivni, u.VytvorenoKym, u.VytvorenoDatumCas, u.ZmenenoKym, u.ZmenenoDatumCas)).ToList();
    }
}

public class GetLokalitaListHandler : IRequestHandler<GetLokalitaListQuery, IReadOnlyList<LokalitaDto>>
{
    private readonly IAppDbContext _db;
    public GetLokalitaListHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<LokalitaDto>> Handle(GetLokalitaListQuery q, CancellationToken ct)
    {
        var query = _db.Lokality.AsQueryable();
        if (q.Aktivni.HasValue) query = query.Where(l => l.Aktivni == q.Aktivni.Value);
        var items = await query.OrderBy(l => l.Name).ToListAsync(ct);
        return items.Select(l => new LokalitaDto(l.LokalitaID, l.ExternalID, l.Name, l.Note, l.Aktivni)).ToList();
    }
}

public class GetTechnikaListHandler : IRequestHandler<GetTechnikaListQuery, IReadOnlyList<TechnikaDto>>
{
    private readonly IAppDbContext _db;
    public GetTechnikaListHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<TechnikaDto>> Handle(GetTechnikaListQuery q, CancellationToken ct)
    {
        var query = _db.Techniky.AsQueryable();
        if (q.Aktivni.HasValue) query = query.Where(t => t.Aktivni == q.Aktivni.Value);
        var items = await query.OrderBy(t => t.Name).ToListAsync(ct);
        return items.Select(t => new TechnikaDto(t.TechnikaID, t.ExternalID, t.Name, t.Note, t.PlanningDays, t.Aktivni, t.RequiresVerification)).ToList();
    }
}

public class GetUrychlovacListHandler : IRequestHandler<GetUrychlovacListQuery, IReadOnlyList<UrychlovacDto>>
{
    private readonly IAppDbContext _db;
    public GetUrychlovacListHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<UrychlovacDto>> Handle(GetUrychlovacListQuery q, CancellationToken ct)
    {
        var query = _db.Urychlovace.AsQueryable();
        if (q.Aktivni.HasValue) query = query.Where(u => u.Aktivni == q.Aktivni.Value);
        var items = await query.OrderBy(u => u.Name).ToListAsync(ct);
        return items.Select(u => new UrychlovacDto(u.UrychlovacID, u.ExternalID, u.Name, u.Note, u.Aktivni)).ToList();
    }
}
