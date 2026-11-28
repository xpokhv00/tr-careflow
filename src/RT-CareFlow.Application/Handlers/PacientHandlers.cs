using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Reads one page of patients.</summary>
public class GetPacientListHandler : IRequestHandler<GetPacientListQuery, PagedResult<PacientDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetPacientListHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetPacientListHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Filters the patients by identifier or by the search text and returns the requested page, ordered by name.</summary>
    /// <param name="q">The filter and the page.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patients of the page and the number of all matching patients.</returns>
    public async Task<PagedResult<PacientDto>> Handle(GetPacientListQuery q, CancellationToken ct)
    {
        IQueryable<Pacient> query = _db.Pacienti.AsQueryable();
        if (q.PacientId.HasValue)
        {
            query = query.Where(p => p.PacientID == q.PacientId.Value);
        }
        else if (!string.IsNullOrWhiteSpace(q.Search))
        {
            // The lambda below is translated to SQL, so it has to stay free of StringComparison overloads.
            string search = q.Search.ToLowerInvariant();
            query = query.Where(p => p.LastName.ToLower().Contains(search) || p.FirstName.ToLower().Contains(search) || p.RodneCislo.Contains(search));
        }

        query = query.OrderBy(p => p.LastName).ThenBy(p => p.FirstName);
        (int page, int pageSize) = Paging.Normalize(q.Page, q.PageSize);
        int total = await query.CountAsync(ct);
        List<Pacient> items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PagedResult<PacientDto>(items.Select(PacientMapper.ToDto).ToList(), total, page, pageSize);
    }
}

/// <summary>Reads one patient with the series that are not deleted.</summary>
public class GetPacientDetailHandler : IRequestHandler<GetPacientDetailQuery, PacientDetailDto?>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetPacientDetailHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetPacientDetailHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Loads the patient and the series with their workflow workers.</summary>
    /// <param name="q">The query with the identifier of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The detail of the patient, or <c>null</c> when the patient does not exist.</returns>
    public async Task<PacientDetailDto?> Handle(GetPacientDetailQuery q, CancellationToken ct)
    {
        Pacient? patient = await _db.Pacienti
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.StazeniUzivatel)
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.KonturaceUzivatel)
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(x => x.PacientID == q.PacientId, ct);
        if (patient is null)
        {
            return null;
        }

        return new PacientDetailDto(
            patient.PacientID, patient.RodneCislo, patient.LastName, patient.FirstName, patient.FullName,
            patient.VytvorenoKym, patient.VytvorenoDatumCas, patient.ZmenenoKym, patient.ZmenenoDatumCas,
            patient.Serie.Select(SerieMapper.ToListItem).ToList());
    }
}

/// <summary>Registers a new patient.</summary>
public class CreatePacientHandler : IRequestHandler<CreatePacientCommand, PacientDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="CreatePacientHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public CreatePacientHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Saves the new patient.</summary>
    /// <param name="cmd">The birth number and the name of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved patient with its identifier.</returns>
    public async Task<PacientDto> Handle(CreatePacientCommand cmd, CancellationToken ct)
    {
        if (await _db.Pacienti.AnyAsync(existing => existing.RodneCislo == cmd.RodneCislo, ct))
        {
            throw new ValidationException(
            [
                new ValidationFailure(nameof(cmd.RodneCislo), $"Pacient s rodným číslem {cmd.RodneCislo} již existuje."),
            ]);
        }

        var patient = new Pacient { RodneCislo = cmd.RodneCislo, LastName = cmd.LastName, FirstName = cmd.FirstName };
        _db.Pacienti.Add(patient);
        await _db.SaveChangesAsync(ct);
        return PacientMapper.ToDto(patient);
    }
}

/// <summary>Corrects the name of a patient.</summary>
public class UpdatePacientHandler : IRequestHandler<UpdatePacientCommand, PacientDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="UpdatePacientHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public UpdatePacientHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Replaces the surname and the first name of the patient.</summary>
    /// <param name="cmd">The identifier and the new name.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patient after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the patient does not exist.</exception>
    public async Task<PacientDto> Handle(UpdatePacientCommand cmd, CancellationToken ct)
    {
        Pacient patient = await _db.Pacienti.FindAsync([cmd.PacientId], ct)
            ?? throw new KeyNotFoundException($"Pacient {cmd.PacientId} not found");
        patient.LastName = cmd.LastName;
        patient.FirstName = cmd.FirstName;
        await _db.SaveChangesAsync(ct);
        return PacientMapper.ToDto(patient);
    }
}

/// <summary>Deletes a patient from the daily work by deleting all the series of the patient.</summary>
public class DeletePacientHandler : IRequestHandler<DeletePacientCommand>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="DeletePacientHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public DeletePacientHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Marks every series of the patient as deleted. The patient row is kept, and an unknown patient is
    /// not reported as an error.
    /// </summary>
    /// <param name="cmd">The command with the identifier of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the change is saved.</returns>
    public async Task Handle(DeletePacientCommand cmd, CancellationToken ct)
    {
        List<Serie> allSeries = await _db.Serie.Where(s => s.PacientID == cmd.PacientId).ToListAsync(ct);
        foreach (Serie series in allSeries)
        {
            series.Odstraneno = true;
        }

        await _db.SaveChangesAsync(ct);
    }
}
