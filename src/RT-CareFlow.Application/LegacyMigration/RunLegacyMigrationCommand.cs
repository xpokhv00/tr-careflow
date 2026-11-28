using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>
/// Migrates the data of the legacy system contained in the given files.
/// </summary>
/// <param name="Source">What triggered the run.</param>
/// <param name="Files">The legacy Access database, or the SQL scripts exported from it.</param>
/// <param name="DryRun">When <c>true</c>, nothing is saved; the result only reports what would happen.</param>
/// <example>
/// <code>
/// var files = new[] { new LegacySourceFile("planovani.accdb", bytes) };
/// LegacyMigrationRunDto run = await sender.Send(
///     new RunLegacyMigrationCommand(LegacyMigrationSource.Upload, files, DryRun: true), cancellationToken);
/// </code>
/// </example>
public sealed record RunLegacyMigrationCommand(
    LegacyMigrationSource Source,
    IReadOnlyList<LegacySourceFile> Files,
    bool DryRun) : IRequest<LegacyMigrationRunDto>;

/// <summary>Rejects a migration request whose files are missing or in an unsupported format.</summary>
public sealed class RunLegacyMigrationValidator : AbstractValidator<RunLegacyMigrationCommand>
{
    /// <summary>Initializes a new instance of the <see cref="RunLegacyMigrationValidator"/> class.</summary>
    /// <param name="readers">The readers of all supported formats.</param>
    public RunLegacyMigrationValidator(IEnumerable<ILegacyDatasetReader> readers)
    {
        ArgumentNullException.ThrowIfNull(readers);

        RuleFor(command => command.Files)
            .NotEmpty()
            .WithMessage("Nebyl nahrán žádný soubor.")
            .Must(files => readers.Any(reader => reader.CanRead(files)))
            .WithMessage("Nepodporovaný formát. Nahrajte jednu databázi původní aplikace (.accdb, .mdb) nebo její SQL skripty (.sql, .txt).")
            .When(command => command.Files is { Count: > 0 }, ApplyConditionTo.CurrentValidator);
    }
}

/// <summary>Reads the legacy files, migrates their content and records the run in the migration history.</summary>
public sealed class RunLegacyMigrationHandler : IRequestHandler<RunLegacyMigrationCommand, LegacyMigrationRunDto>
{
    private readonly IAppDbContext _db;
    private readonly IEnumerable<ILegacyDatasetReader> _readers;
    private readonly LegacyDatasetMigrator _migrator;
    private readonly ICurrentUserService _currentUser;
    private readonly TimeProvider _clock;
    private readonly ILogger<RunLegacyMigrationHandler> _logger;

    /// <summary>Initializes a new instance of the <see cref="RunLegacyMigrationHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="readers">The readers of all supported formats.</param>
    /// <param name="migrator">The migrator that stages the changes.</param>
    /// <param name="currentUser">The user who started the run.</param>
    /// <param name="clock">Source of the current time.</param>
    /// <param name="logger">The logger.</param>
    public RunLegacyMigrationHandler(
        IAppDbContext db,
        IEnumerable<ILegacyDatasetReader> readers,
        LegacyDatasetMigrator migrator,
        ICurrentUserService currentUser,
        TimeProvider clock,
        ILogger<RunLegacyMigrationHandler> logger)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(readers);
        ArgumentNullException.ThrowIfNull(migrator);
        ArgumentNullException.ThrowIfNull(currentUser);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(logger);

        _db = db;
        _readers = readers;
        _migrator = migrator;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    /// <summary>Runs the migration.</summary>
    /// <param name="request">The migration request.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The outcome of the run, including a failed one.</returns>
    public async Task<LegacyMigrationRunDto> Handle(RunLegacyMigrationCommand request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        ILegacyDatasetReader reader = _readers.First(candidate => candidate.CanRead(request.Files));
        var result = new LegacyMigrationRunDto(
            LegacyMigrationRunID: null,
            request.DryRun,
            request.Source,
            reader.Format,
            request.Files.Select(file => file.FileName).ToList(),
            LegacyMigrationStatus.Failed,
            _clock.GetUtcNow().UtcDateTime,
            FinishedAt: null,
            _currentUser.UserName,
            Entities: [],
            Issues: [],
            ErrorMessage: null);

        var report = new LegacyMigrationReport();
        try
        {
            LegacyReadResult read = await reader.ReadAsync(request.Files, cancellationToken);
            foreach (LegacyMigrationIssue issue in read.Issues)
            {
                report.AddIssue(issue);
            }

            await _migrator.MigrateAsync(read.Dataset, report, cancellationToken);
            result = result with
            {
                Status = report.Issues.Count == 0 ? LegacyMigrationStatus.Completed : LegacyMigrationStatus.CompletedWithIssues,
                FinishedAt = _clock.GetUtcNow().UtcDateTime,
                Entities = report.Entities,
                Issues = report.Issues,
            };

            return await CompleteAsync(result, cancellationToken);
        }
        catch (Exception exception) when (exception is LegacyDataException or DbUpdateException)
        {
            _logger.LogWarning(exception, "Legacy migration from {Files} failed", result.SourceFiles);
            _db.DiscardChanges();
            result = result with
            {
                Status = LegacyMigrationStatus.Failed,
                FinishedAt = _clock.GetUtcNow().UtcDateTime,
                Entities = [],
                Issues = report.Issues,
                ErrorMessage = exception is LegacyDataException ? exception.Message : exception.GetBaseException().Message,
            };

            return await CompleteAsync(result, cancellationToken);
        }
    }

    /// <summary>
    /// Saves the staged records together with the history entry in one database transaction,
    /// or throws the staged records away for a dry run.
    /// </summary>
    private async Task<LegacyMigrationRunDto> CompleteAsync(LegacyMigrationRunDto result, CancellationToken cancellationToken)
    {
        if (result.DryRun)
        {
            _db.DiscardChanges();
            return result;
        }

        LegacyMigrationRun run = result.ToEntity();
        _db.LegacyMigrationRuns.Add(run);
        await _db.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Legacy migration run {RunId} from {Files} finished with status {Status} and {IssueCount} issues",
            run.LegacyMigrationRunID,
            result.SourceFiles,
            result.Status,
            result.Issues.Count);

        return result with { LegacyMigrationRunID = run.LegacyMigrationRunID };
    }
}
