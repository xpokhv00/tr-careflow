using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class ArchiveSerieHandler : IRequestHandler<ArchiveSerieCommand>
{
    private readonly IAppDbContext _db;
    public ArchiveSerieHandler(IAppDbContext db) => _db = db;

    public async Task Handle(ArchiveSerieCommand cmd, CancellationToken ct)
    {
        var serie = await _db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        serie.Archivovano = true;
        await _db.SaveChangesAsync(ct);
    }
}

public class RestoreSerieHandler : IRequestHandler<RestoreSerieCommand>
{
    private readonly IAppDbContext _db;
    public RestoreSerieHandler(IAppDbContext db) => _db = db;

    public async Task Handle(RestoreSerieCommand cmd, CancellationToken ct)
    {
        var serie = await _db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        serie.Archivovano = false;
        await _db.SaveChangesAsync(ct);
    }
}
