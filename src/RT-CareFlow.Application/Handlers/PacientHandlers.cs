using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class GetPacientListHandler : IRequestHandler<GetPacientListQuery, PagedResult<PacientDto>>
{
    private readonly IAppDbContext _db;
    public GetPacientListHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<PacientDto>> Handle(GetPacientListQuery q, CancellationToken ct)
    {
        var query = _db.Pacienti.AsQueryable();
        if (q.PacientId.HasValue)
        {
            query = query.Where(p => p.PacientID == q.PacientId.Value);
        }
        else if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var s = q.Search.ToLower();
            query = query.Where(p => p.LastName.ToLower().Contains(s) || p.FirstName.ToLower().Contains(s) || p.RodneCislo.Contains(s));
        }
        query = query.OrderBy(p => p.LastName).ThenBy(p => p.FirstName);
        var total = await query.CountAsync(ct);
        var items = await query.Skip((q.Page - 1) * q.PageSize).Take(q.PageSize).ToListAsync(ct);
        return new PagedResult<PacientDto>(items.Select(PacientMapper.ToDto).ToList(), total, q.Page, q.PageSize);
    }
}

public class GetPacientDetailHandler : IRequestHandler<GetPacientDetailQuery, PacientDetailDto?>
{
    private readonly IAppDbContext _db;
    public GetPacientDetailHandler(IAppDbContext db) => _db = db;

    public async Task<PacientDetailDto?> Handle(GetPacientDetailQuery q, CancellationToken ct)
    {
        var p = await _db.Pacienti
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.StazeniUzivatel)
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.KonturaceUzivatel)
            .Include(x => x.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(x => x.PacientID == q.PacientId, ct);
        if (p is null) return null;

        return new PacientDetailDto(
            p.PacientID, p.RodneCislo, p.LastName, p.FirstName, p.FullName,
            p.VytvorenoKym, p.VytvorenoDatumCas, p.ZmenenoKym, p.ZmenenoDatumCas,
            p.Serie.Select(SerieMapper.ToListItem).ToList()
        );
    }
}

public class CreatePacientHandler : IRequestHandler<CreatePacientCommand, PacientDto>
{
    private readonly IAppDbContext _db;
    public CreatePacientHandler(IAppDbContext db) => _db = db;

    public async Task<PacientDto> Handle(CreatePacientCommand cmd, CancellationToken ct)
    {
        var p = new Pacient { RodneCislo = cmd.RodneCislo, LastName = cmd.LastName, FirstName = cmd.FirstName };
        _db.Pacienti.Add(p);
        await _db.SaveChangesAsync(ct);
        return PacientMapper.ToDto(p);
    }
}

public class UpdatePacientHandler : IRequestHandler<UpdatePacientCommand, PacientDto>
{
    private readonly IAppDbContext _db;
    public UpdatePacientHandler(IAppDbContext db) => _db = db;

    public async Task<PacientDto> Handle(UpdatePacientCommand cmd, CancellationToken ct)
    {
        var p = await _db.Pacienti.FindAsync([cmd.PacientId], ct)
            ?? throw new KeyNotFoundException($"Pacient {cmd.PacientId} not found");
        p.LastName = cmd.LastName;
        p.FirstName = cmd.FirstName;
        await _db.SaveChangesAsync(ct);
        return PacientMapper.ToDto(p);
    }
}

public class DeletePacientHandler : IRequestHandler<DeletePacientCommand>
{
    private readonly IAppDbContext _db;
    public DeletePacientHandler(IAppDbContext db) => _db = db;

    public async Task Handle(DeletePacientCommand cmd, CancellationToken ct)
    {
        var series = await _db.Serie.Where(s => s.PacientID == cmd.PacientId).ToListAsync(ct);
        foreach (var s in series) s.Odstraneno = true;
        await _db.SaveChangesAsync(ct);
    }
}
