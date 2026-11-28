using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.LegacyMigration;

/// <summary>Migrates the legacy data shipped with the application when it starts for the first time.</summary>
public interface ILegacyStartupMigration
{
    /// <summary>
    /// Migrates the legacy files found in the configured folder, unless a migration has already succeeded.
    /// A failure is logged and never stops the application from starting.
    /// </summary>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>A task that completes when the migration has finished or was skipped.</returns>
    Task RunAsync(CancellationToken cancellationToken = default);
}

/// <summary>Default implementation of <see cref="ILegacyStartupMigration"/>.</summary>
public sealed class LegacyStartupMigration : ILegacyStartupMigration
{
    private static readonly string[] s_databaseExtensions = [".accdb", ".mdb"];
    private static readonly string[] s_scriptExtensions = [".sql"];

    private readonly ISender _sender;
    private readonly IAppDbContext _db;
    private readonly LegacyStartupMigrationOptions _options;
    private readonly ILogger<LegacyStartupMigration> _logger;

    /// <summary>Initializes a new instance of the <see cref="LegacyStartupMigration"/> class.</summary>
    /// <param name="sender">Sends the migration command.</param>
    /// <param name="db">The database context.</param>
    /// <param name="options">Migration settings.</param>
    /// <param name="logger">The logger.</param>
    public LegacyStartupMigration(
        ISender sender,
        IAppDbContext db,
        IOptions<LegacyMigrationOptions> options,
        ILogger<LegacyStartupMigration> logger)
    {
        ArgumentNullException.ThrowIfNull(sender);
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(logger);

        _sender = sender;
        _db = db;
        _options = options.Value.Startup;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task RunAsync(CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            _logger.LogInformation("Legacy migration at startup is disabled");
            return;
        }

        string folder = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, _options.SourceFolder));
        List<string> paths = FindSourceFiles(folder);
        if (paths.Count == 0)
        {
            _logger.LogInformation("No legacy files found in {Folder}; nothing to migrate at startup", folder);
            return;
        }

        try
        {
            if (await _db.LegacyMigrationRuns.AnyAsync(run => run.Status != LegacyMigrationStatus.Failed, cancellationToken))
            {
                _logger.LogInformation("Legacy data has already been migrated; skipping the startup migration");
                return;
            }

            var files = new List<LegacySourceFile>();
            foreach (string path in paths)
            {
                files.Add(new LegacySourceFile(Path.GetFileName(path), await File.ReadAllBytesAsync(path, cancellationToken)));
            }

            LegacyMigrationRunDto run = await _sender.Send(
                new RunLegacyMigrationCommand(LegacyMigrationSource.Startup, files, DryRun: false), cancellationToken);

            _logger.LogInformation(
                "Startup legacy migration finished with status {Status}: {Created} records created, {IssueCount} issues",
                run.Status,
                run.Entities.Sum(entity => entity.Created),
                run.Issues.Count);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            _logger.LogError(exception, "Startup legacy migration from {Folder} failed", folder);
        }
    }

    /// <summary>A single Access database wins over SQL scripts, because the two formats cannot be mixed in one run.</summary>
    private static List<string> FindSourceFiles(string folder)
    {
        if (!Directory.Exists(folder))
        {
            return [];
        }

        List<string> all = Directory.EnumerateFiles(folder).OrderBy(path => path, StringComparer.Ordinal).ToList();
        List<string> databases = all.Where(path => HasExtension(path, s_databaseExtensions)).ToList();

        return databases.Count == 1 ? databases : all.Where(path => HasExtension(path, s_scriptExtensions)).ToList();
    }

    private static bool HasExtension(string path, string[] extensions) =>
        extensions.Contains(Path.GetExtension(path).ToLowerInvariant(), StringComparer.Ordinal);
}
