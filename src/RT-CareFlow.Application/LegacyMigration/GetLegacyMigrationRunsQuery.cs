using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>Returns the history of legacy migration runs, newest first.</summary>
public sealed record GetLegacyMigrationRunsQuery : IRequest<IReadOnlyList<LegacyMigrationRunDto>>;

/// <summary>Reads the history of legacy migration runs.</summary>
public sealed class GetLegacyMigrationRunsHandler : IRequestHandler<GetLegacyMigrationRunsQuery, IReadOnlyList<LegacyMigrationRunDto>>
{
    private const int MaxRuns = 100;

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetLegacyMigrationRunsHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetLegacyMigrationRunsHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Reads the most recent runs.</summary>
    /// <param name="request">The query.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The runs, newest first.</returns>
    public async Task<IReadOnlyList<LegacyMigrationRunDto>> Handle(GetLegacyMigrationRunsQuery request, CancellationToken cancellationToken)
    {
        List<LegacyMigrationRun> runs = await _db.LegacyMigrationRuns
            .AsNoTracking()
            .OrderByDescending(run => run.StartedAt)
            .ThenByDescending(run => run.LegacyMigrationRunID)
            .Take(MaxRuns)
            .ToListAsync(cancellationToken);

        return runs.Select(LegacyMigrationRunDto.FromEntity).ToList();
    }
}
