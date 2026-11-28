using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Lists the courses of a series.</summary>
public class GetKurzListHandler : IRequestHandler<GetKurzListQuery, IReadOnlyList<KurzDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetKurzListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetKurzListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads either the active or the deleted courses of the series.</summary>
    /// <param name="q">The identifier of the series and which courses are wanted.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The courses with the names of their location, technique and accelerator.</returns>
    public async Task<IReadOnlyList<KurzDto>> Handle(GetKurzListQuery q, CancellationToken ct)
    {
        List<Kurz> courses = await _db.Kurzy
            .Include(k => k.Lokalita)
            .Include(k => k.Technika)
            .Include(k => k.Urychlovac)
            .Where(k => k.SerieID == q.SerieId && k.Aktivni == !q.Archived)
            .ToListAsync(ct);
        return courses.Select(KurzMapper.ToDto).ToList();
    }
}

/// <summary>Reads one course.</summary>
public class GetKurzDetailHandler : IRequestHandler<GetKurzDetailQuery, KurzDto?>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetKurzDetailHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetKurzDetailHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Loads the course, whether it is active or deleted.</summary>
    /// <param name="q">The query with the identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The course, or <c>null</c> when it does not exist.</returns>
    public async Task<KurzDto?> Handle(GetKurzDetailQuery q, CancellationToken ct)
    {
        Kurz? course = await _db.Kurzy
            .Include(x => x.Lokalita)
            .Include(x => x.Technika)
            .Include(x => x.Urychlovac)
            .FirstOrDefaultAsync(x => x.KurzID == q.KurzId, ct);
        return course is null ? null : KurzMapper.ToDto(course);
    }
}

/// <summary>Adds a course to a series.</summary>
public class CreateKurzHandler : IRequestHandler<CreateKurzCommand, KurzDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="CreateKurzHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public CreateKurzHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Saves the new course and reads it back with the names of the referenced codebook items.</summary>
    /// <param name="cmd">The values of the new course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved course.</returns>
    public async Task<KurzDto> Handle(CreateKurzCommand cmd, CancellationToken ct)
    {
        var course = new Kurz
        {
            SerieID = cmd.SerieId,
            Name = cmd.Name,
            LokalitaID = cmd.LokalitaId,
            TechnikaID = cmd.TechnikaId,
            UrychlovacID = cmd.UrychlovacId,
            Naplanovano = cmd.Naplanovano,
            Overeno = cmd.Overeno,
            Note = cmd.Note,
        };
        _db.Kurzy.Add(course);
        await _db.SaveChangesAsync(ct);
        Kurz loaded = await _db.Kurzy
            .Include(x => x.Lokalita)
            .Include(x => x.Technika)
            .Include(x => x.Urychlovac)
            .FirstAsync(x => x.KurzID == course.KurzID, ct);
        return KurzMapper.ToDto(loaded);
    }
}

/// <summary>Changes a course.</summary>
public class UpdateKurzHandler : IRequestHandler<UpdateKurzCommand, KurzDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="UpdateKurzHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public UpdateKurzHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Replaces the values of the course and reads it back with the names of the referenced codebook items.</summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The course after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the course does not exist.</exception>
    public async Task<KurzDto> Handle(UpdateKurzCommand cmd, CancellationToken ct)
    {
        Kurz course = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        course.Name = cmd.Name;
        course.LokalitaID = cmd.LokalitaId;
        course.TechnikaID = cmd.TechnikaId;
        course.UrychlovacID = cmd.UrychlovacId;
        course.Naplanovano = cmd.Naplanovano;
        course.Overeno = cmd.Overeno;
        course.Note = cmd.Note;
        await _db.SaveChangesAsync(ct);
        Kurz loaded = await _db.Kurzy
            .Include(x => x.Lokalita)
            .Include(x => x.Technika)
            .Include(x => x.Urychlovac)
            .FirstAsync(x => x.KurzID == course.KurzID, ct);
        return KurzMapper.ToDto(loaded);
    }
}

/// <summary>Deletes a course by marking it as inactive.</summary>
public class DeleteKurzHandler : IRequestHandler<DeleteKurzCommand>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="DeleteKurzHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public DeleteKurzHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Marks the course as inactive; the row stays in the database.</summary>
    /// <param name="cmd">The command with the identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the change is saved.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the course does not exist.</exception>
    public async Task Handle(DeleteKurzCommand cmd, CancellationToken ct)
    {
        Kurz course = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        course.Aktivni = false;
        await _db.SaveChangesAsync(ct);
    }
}

/// <summary>Brings a deleted course back.</summary>
public class RestoreKurzHandler : IRequestHandler<RestoreKurzCommand>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="RestoreKurzHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public RestoreKurzHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Marks the course as active again.</summary>
    /// <param name="cmd">The command with the identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the change is saved.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the course does not exist.</exception>
    public async Task Handle(RestoreKurzCommand cmd, CancellationToken ct)
    {
        Kurz course = await _db.Kurzy.FindAsync([cmd.KurzId], ct)
            ?? throw new KeyNotFoundException($"Kurz {cmd.KurzId} not found");
        course.Aktivni = true;
        await _db.SaveChangesAsync(ct);
    }
}
