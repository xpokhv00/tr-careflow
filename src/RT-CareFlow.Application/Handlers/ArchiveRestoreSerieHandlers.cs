using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Moves a series to the archive.</summary>
public class ArchiveSerieHandler : IRequestHandler<ArchiveSerieCommand>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="ArchiveSerieHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public ArchiveSerieHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Marks the series as archived.</summary>
    /// <param name="cmd">The command with the identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the change is saved.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the series does not exist.</exception>
    public async Task Handle(ArchiveSerieCommand cmd, CancellationToken ct)
    {
        Serie series = await _db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        series.Archivovano = true;
        await _db.SaveChangesAsync(ct);
    }
}

/// <summary>Takes a series out of the archive.</summary>
public class RestoreSerieHandler : IRequestHandler<RestoreSerieCommand>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="RestoreSerieHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public RestoreSerieHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Clears the archived mark of the series.</summary>
    /// <param name="cmd">The command with the identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the change is saved.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the series does not exist.</exception>
    public async Task Handle(RestoreSerieCommand cmd, CancellationToken ct)
    {
        Serie series = await _db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        series.Archivovano = false;
        await _db.SaveChangesAsync(ct);
    }
}
