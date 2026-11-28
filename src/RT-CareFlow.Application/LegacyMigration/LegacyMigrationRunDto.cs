using System.Text.Json;
using System.Text.Json.Serialization;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>Result of one legacy migration run as returned by the API.</summary>
/// <param name="LegacyMigrationRunID">Identifier of the stored run; <c>null</c> for a dry run.</param>
/// <param name="DryRun">Whether the run only reported what would happen without saving anything.</param>
/// <param name="Source">What triggered the run.</param>
/// <param name="SourceFormat">Format of the legacy data.</param>
/// <param name="SourceFiles">Names of the processed files.</param>
/// <param name="Status">Outcome of the run.</param>
/// <param name="StartedAt">UTC timestamp when the run started.</param>
/// <param name="FinishedAt">UTC timestamp when the run finished.</param>
/// <param name="StartedBy">User or process that started the run.</param>
/// <param name="Entities">Counters per kind of record.</param>
/// <param name="Issues">Problems found in the legacy data.</param>
/// <param name="ErrorMessage">Reason of a failed run.</param>
public sealed record LegacyMigrationRunDto(
    int? LegacyMigrationRunID,
    bool DryRun,
    LegacyMigrationSource Source,
    LegacySourceFormat SourceFormat,
    IReadOnlyList<string> SourceFiles,
    LegacyMigrationStatus Status,
    DateTime StartedAt,
    DateTime? FinishedAt,
    string StartedBy,
    IReadOnlyList<LegacyEntitySummary> Entities,
    IReadOnlyList<LegacyMigrationIssue> Issues,
    string? ErrorMessage)
{
    private static readonly JsonSerializerOptions s_storageOptions = new()
    {
        Converters = { new JsonStringEnumConverter() },
    };

    /// <summary>Converts a stored run to the API shape.</summary>
    /// <param name="run">The stored run.</param>
    /// <returns>The run as returned by the API.</returns>
    public static LegacyMigrationRunDto FromEntity(LegacyMigrationRun run)
    {
        ArgumentNullException.ThrowIfNull(run);

        return new LegacyMigrationRunDto(
            run.LegacyMigrationRunID,
            DryRun: false,
            run.Source,
            run.SourceFormat,
            Deserialize<string>(run.SourceFiles),
            run.Status,
            run.StartedAt,
            run.FinishedAt,
            run.StartedBy,
            Deserialize<LegacyEntitySummary>(run.EntitySummary),
            Deserialize<LegacyMigrationIssue>(run.Issues),
            run.ErrorMessage);
    }

    /// <summary>Converts the run to the entity stored in the migration history.</summary>
    /// <returns>A new, not yet saved entity.</returns>
    public LegacyMigrationRun ToEntity() => new()
    {
        Source = Source,
        SourceFormat = SourceFormat,
        SourceFiles = JsonSerializer.Serialize(SourceFiles, s_storageOptions),
        Status = Status,
        StartedAt = StartedAt,
        FinishedAt = FinishedAt,
        StartedBy = StartedBy,
        EntitySummary = JsonSerializer.Serialize(Entities, s_storageOptions),
        Issues = JsonSerializer.Serialize(Issues, s_storageOptions),
        ErrorMessage = ErrorMessage,
    };

    private static List<TItem> Deserialize<TItem>(string json) =>
        JsonSerializer.Deserialize<List<TItem>>(json, s_storageOptions) ?? [];
}
