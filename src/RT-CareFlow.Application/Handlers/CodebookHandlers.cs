using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Lists the workers of the department.</summary>
public class GetUzivatelListHandler : IRequestHandler<GetUzivatelListQuery, IReadOnlyList<UzivatelDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetUzivatelListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetUzivatelListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads the workers that match the filter, ordered by surname and first name.</summary>
    /// <param name="q">The query with the optional profession and activity filters.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching workers.</returns>
    public async Task<IReadOnlyList<UzivatelDto>> Handle(GetUzivatelListQuery q, CancellationToken ct)
    {
        IQueryable<Uzivatel> query = _db.Uzivatele.AsQueryable();
        if (q.Role.HasValue)
        {
            query = query.Where(u => u.Role == q.Role.Value);
        }

        if (q.Aktivni.HasValue)
        {
            query = query.Where(u => u.Aktivni == q.Aktivni.Value);
        }

        List<Uzivatel> items = await query.OrderBy(u => u.LastName).ThenBy(u => u.FirstName).ToListAsync(ct);
        return items.Select(u => new UzivatelDto(u.UzivatelID, u.ExternalID, u.LastName, u.FirstName, u.FullName, u.Role, u.Aktivni, u.VytvorenoKym, u.VytvorenoDatumCas, u.ZmenenoKym, u.ZmenenoDatumCas)).ToList();
    }
}

/// <summary>Lists the codebook of anatomical locations.</summary>
public class GetLokalitaListHandler : IRequestHandler<GetLokalitaListQuery, IReadOnlyList<LokalitaDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetLokalitaListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetLokalitaListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads the locations that match the filter, ordered by name.</summary>
    /// <param name="q">The query with the optional activity filter.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching locations.</returns>
    public async Task<IReadOnlyList<LokalitaDto>> Handle(GetLokalitaListQuery q, CancellationToken ct)
    {
        IQueryable<Lokalita> query = _db.Lokality.AsQueryable();
        if (q.Aktivni.HasValue)
        {
            query = query.Where(l => l.Aktivni == q.Aktivni.Value);
        }

        List<Lokalita> items = await query.OrderBy(l => l.Name).ToListAsync(ct);
        return items.Select(l => new LokalitaDto(l.LokalitaID, l.ExternalID, l.Name, l.Note, l.Aktivni)).ToList();
    }
}

/// <summary>Lists the codebook of irradiation techniques.</summary>
public class GetTechnikaListHandler : IRequestHandler<GetTechnikaListQuery, IReadOnlyList<TechnikaDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetTechnikaListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetTechnikaListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads the techniques that match the filter, ordered by name.</summary>
    /// <param name="q">The query with the optional activity filter.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching techniques.</returns>
    public async Task<IReadOnlyList<TechnikaDto>> Handle(GetTechnikaListQuery q, CancellationToken ct)
    {
        IQueryable<Technika> query = _db.Techniky.AsQueryable();
        if (q.Aktivni.HasValue)
        {
            query = query.Where(t => t.Aktivni == q.Aktivni.Value);
        }

        List<Technika> items = await query.OrderBy(t => t.Name).ToListAsync(ct);
        return items.Select(t => new TechnikaDto(t.TechnikaID, t.ExternalID, t.Name, t.Note, t.PlanningDays, t.Aktivni, t.RequiresVerification)).ToList();
    }
}

/// <summary>Lists the codebook of accelerators.</summary>
public class GetUrychlovacListHandler : IRequestHandler<GetUrychlovacListQuery, IReadOnlyList<UrychlovacDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetUrychlovacListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetUrychlovacListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads the accelerators that match the filter, ordered by name.</summary>
    /// <param name="q">The query with the optional activity filter.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching accelerators.</returns>
    public async Task<IReadOnlyList<UrychlovacDto>> Handle(GetUrychlovacListQuery q, CancellationToken ct)
    {
        IQueryable<Urychlovac> query = _db.Urychlovace.AsQueryable();
        if (q.Aktivni.HasValue)
        {
            query = query.Where(u => u.Aktivni == q.Aktivni.Value);
        }

        List<Urychlovac> items = await query.OrderBy(u => u.Name).ToListAsync(ct);
        return items.Select(u => new UrychlovacDto(u.UrychlovacID, u.ExternalID, u.Name, u.Note, u.Aktivni)).ToList();
    }
}

/// <summary>Adds an accelerator to the codebook.</summary>
public class CreateUrychlovacHandler : IRequestHandler<CreateUrychlovacCommand, UrychlovacDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="CreateUrychlovacHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public CreateUrychlovacHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Saves the new accelerator.</summary>
    /// <param name="cmd">The values of the new accelerator.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved accelerator with its identifier.</returns>
    public async Task<UrychlovacDto> Handle(CreateUrychlovacCommand cmd, CancellationToken ct)
    {
        var accelerator = new Urychlovac { Name = cmd.Name, Note = cmd.Note, Aktivni = cmd.Aktivni };
        _db.Urychlovace.Add(accelerator);
        await _db.SaveChangesAsync(ct);
        return new UrychlovacDto(accelerator.UrychlovacID, accelerator.ExternalID, accelerator.Name, accelerator.Note, accelerator.Aktivni);
    }
}

/// <summary>Changes an accelerator in the codebook.</summary>
public class UpdateUrychlovacHandler : IRequestHandler<UpdateUrychlovacCommand, UrychlovacDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="UpdateUrychlovacHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public UpdateUrychlovacHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Replaces the values of the accelerator.</summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The accelerator after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the accelerator does not exist.</exception>
    public async Task<UrychlovacDto> Handle(UpdateUrychlovacCommand cmd, CancellationToken ct)
    {
        Urychlovac accelerator = await _db.Urychlovace.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        accelerator.Name = cmd.Name;
        accelerator.Note = cmd.Note;
        accelerator.Aktivni = cmd.Aktivni;
        await _db.SaveChangesAsync(ct);
        return new UrychlovacDto(accelerator.UrychlovacID, accelerator.ExternalID, accelerator.Name, accelerator.Note, accelerator.Aktivni);
    }
}

/// <summary>Adds an irradiation technique to the codebook.</summary>
public class CreateTechnikaHandler : IRequestHandler<CreateTechnikaCommand, TechnikaDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="CreateTechnikaHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public CreateTechnikaHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Saves the new technique.</summary>
    /// <param name="cmd">The values of the new technique.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved technique with its identifier.</returns>
    public async Task<TechnikaDto> Handle(CreateTechnikaCommand cmd, CancellationToken ct)
    {
        var technique = new Technika
        {
            Name = cmd.Name,
            Note = cmd.Note,
            PlanningDays = cmd.PlanningDays,
            Aktivni = cmd.Aktivni,
            RequiresVerification = cmd.RequiresVerification,
        };
        _db.Techniky.Add(technique);
        await _db.SaveChangesAsync(ct);
        return new TechnikaDto(technique.TechnikaID, technique.ExternalID, technique.Name, technique.Note, technique.PlanningDays, technique.Aktivni, technique.RequiresVerification);
    }
}

/// <summary>Changes an irradiation technique in the codebook.</summary>
public class UpdateTechnikaHandler : IRequestHandler<UpdateTechnikaCommand, TechnikaDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="UpdateTechnikaHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public UpdateTechnikaHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Replaces the values of the technique.</summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The technique after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the technique does not exist.</exception>
    public async Task<TechnikaDto> Handle(UpdateTechnikaCommand cmd, CancellationToken ct)
    {
        Technika technique = await _db.Techniky.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        technique.Name = cmd.Name;
        technique.Note = cmd.Note;
        technique.PlanningDays = cmd.PlanningDays;
        technique.Aktivni = cmd.Aktivni;
        technique.RequiresVerification = cmd.RequiresVerification;
        await _db.SaveChangesAsync(ct);
        return new TechnikaDto(technique.TechnikaID, technique.ExternalID, technique.Name, technique.Note, technique.PlanningDays, technique.Aktivni, technique.RequiresVerification);
    }
}

/// <summary>Adds an anatomical location to the codebook.</summary>
public class CreateLokalitaHandler : IRequestHandler<CreateLokalitaCommand, LokalitaDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="CreateLokalitaHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public CreateLokalitaHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Saves the new location.</summary>
    /// <param name="cmd">The values of the new location.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved location with its identifier.</returns>
    public async Task<LokalitaDto> Handle(CreateLokalitaCommand cmd, CancellationToken ct)
    {
        var location = new Lokalita { Name = cmd.Name, Note = cmd.Note, Aktivni = cmd.Aktivni };
        _db.Lokality.Add(location);
        await _db.SaveChangesAsync(ct);
        return new LokalitaDto(location.LokalitaID, location.ExternalID, location.Name, location.Note, location.Aktivni);
    }
}

/// <summary>Changes an anatomical location in the codebook.</summary>
public class UpdateLokalitaHandler : IRequestHandler<UpdateLokalitaCommand, LokalitaDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="UpdateLokalitaHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public UpdateLokalitaHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Replaces the values of the location.</summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The location after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the location does not exist.</exception>
    public async Task<LokalitaDto> Handle(UpdateLokalitaCommand cmd, CancellationToken ct)
    {
        Lokalita location = await _db.Lokality.FindAsync([cmd.Id], ct) ?? throw new KeyNotFoundException();
        location.Name = cmd.Name;
        location.Note = cmd.Note;
        location.Aktivni = cmd.Aktivni;
        await _db.SaveChangesAsync(ct);
        return new LokalitaDto(location.LokalitaID, location.ExternalID, location.Name, location.Note, location.Aktivni);
    }
}
