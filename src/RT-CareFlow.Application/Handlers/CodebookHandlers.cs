using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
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

public class CreateUrychlovacHandler : IRequestHandler<CreateUrychlovacCommand, UrychlovacDto>
{
    private readonly IAppDbContext _db;
    public CreateUrychlovacHandler(IAppDbContext db) => _db = db;
    public async Task<UrychlovacDto> Handle(CreateUrychlovacCommand cmd, CancellationToken ct)
    {
        var e = new Urychlovac { Name = cmd.Name, Note = cmd.Note, Aktivni = cmd.Aktivni };
        _db.Urychlovace.Add(e);
        await _db.SaveChangesAsync(ct);
        return new UrychlovacDto(e.UrychlovacID, e.ExternalID, e.Name, e.Note, e.Aktivni);
    }
}

public class UpdateUrychlovacHandler : IRequestHandler<UpdateUrychlovacCommand, UrychlovacDto>
{
    private readonly IAppDbContext _db;
    public UpdateUrychlovacHandler(IAppDbContext db) => _db = db;
    public async Task<UrychlovacDto> Handle(UpdateUrychlovacCommand cmd, CancellationToken ct)
    {
        var e = await _db.Urychlovace.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        e.Name = cmd.Name; e.Note = cmd.Note; e.Aktivni = cmd.Aktivni;
        await _db.SaveChangesAsync(ct);
        return new UrychlovacDto(e.UrychlovacID, e.ExternalID, e.Name, e.Note, e.Aktivni);
    }
}

public class CreateTechnikaHandler : IRequestHandler<CreateTechnikaCommand, TechnikaDto>
{
    private readonly IAppDbContext _db;
    public CreateTechnikaHandler(IAppDbContext db) => _db = db;
    public async Task<TechnikaDto> Handle(CreateTechnikaCommand cmd, CancellationToken ct)
    {
        var e = new Technika { Name = cmd.Name, Note = cmd.Note, PlanningDays = cmd.PlanningDays, Aktivni = cmd.Aktivni, RequiresVerification = cmd.RequiresVerification };
        _db.Techniky.Add(e);
        await _db.SaveChangesAsync(ct);
        return new TechnikaDto(e.TechnikaID, e.ExternalID, e.Name, e.Note, e.PlanningDays, e.Aktivni, e.RequiresVerification);
    }
}

public class UpdateTechnikaHandler : IRequestHandler<UpdateTechnikaCommand, TechnikaDto>
{
    private readonly IAppDbContext _db;
    public UpdateTechnikaHandler(IAppDbContext db) => _db = db;
    public async Task<TechnikaDto> Handle(UpdateTechnikaCommand cmd, CancellationToken ct)
    {
        var e = await _db.Techniky.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        e.Name = cmd.Name; e.Note = cmd.Note; e.PlanningDays = cmd.PlanningDays; e.Aktivni = cmd.Aktivni; e.RequiresVerification = cmd.RequiresVerification;
        await _db.SaveChangesAsync(ct);
        return new TechnikaDto(e.TechnikaID, e.ExternalID, e.Name, e.Note, e.PlanningDays, e.Aktivni, e.RequiresVerification);
    }
}

public class CreateLokalitaHandler : IRequestHandler<CreateLokalitaCommand, LokalitaDto>
{
    private readonly IAppDbContext _db;
    public CreateLokalitaHandler(IAppDbContext db) => _db = db;
    public async Task<LokalitaDto> Handle(CreateLokalitaCommand cmd, CancellationToken ct)
    {
        var e = new Lokalita { Name = cmd.Name, Note = cmd.Note, Aktivni = cmd.Aktivni };
        _db.Lokality.Add(e);
        await _db.SaveChangesAsync(ct);
        return new LokalitaDto(e.LokalitaID, e.ExternalID, e.Name, e.Note, e.Aktivni);
    }
}

public class UpdateLokalitaHandler : IRequestHandler<UpdateLokalitaCommand, LokalitaDto>
{
    private readonly IAppDbContext _db;
    public UpdateLokalitaHandler(IAppDbContext db) => _db = db;
    public async Task<LokalitaDto> Handle(UpdateLokalitaCommand cmd, CancellationToken ct)
    {
        var e = await _db.Lokality.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        e.Name = cmd.Name; e.Note = cmd.Note; e.Aktivni = cmd.Aktivni;
        await _db.SaveChangesAsync(ct);
        return new LokalitaDto(e.LokalitaID, e.ExternalID, e.Name, e.Note, e.Aktivni);
    }
}
