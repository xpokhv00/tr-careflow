namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One execution of the legacy data migration, kept as the audit trail of what was taken over from the old system.
/// </summary>
public class LegacyMigrationRun
{
    /// <summary>Gets or sets the primary key.</summary>
    public int LegacyMigrationRunID { get; set; }

    /// <summary>Gets or sets what triggered the run.</summary>
    public LegacyMigrationSource Source { get; set; }

    /// <summary>Gets or sets the format of the legacy data.</summary>
    public LegacySourceFormat SourceFormat { get; set; }

    /// <summary>Gets or sets the names of the processed files as a JSON array.</summary>
    public string SourceFiles { get; set; } = "[]";

    /// <summary>Gets or sets the outcome.</summary>
    public LegacyMigrationStatus Status { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the run started.</summary>
    public DateTime StartedAt { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the run finished.</summary>
    public DateTime? FinishedAt { get; set; }

    /// <summary>Gets or sets the user or process that started the run.</summary>
    public string StartedBy { get; set; } = default!;

    /// <summary>Gets or sets the per-entity counters as JSON.</summary>
    public string EntitySummary { get; set; } = "[]";

    /// <summary>Gets or sets the reported issues as JSON.</summary>
    public string Issues { get; set; } = "[]";

    /// <summary>Gets or sets the reason of a failed run.</summary>
    public string? ErrorMessage { get; set; }
}

/// <summary>Triggers of a legacy migration run.</summary>
public enum LegacyMigrationSource
{
    /// <summary>Files uploaded by an operator through the API.</summary>
    Upload,

    /// <summary>Files found in the configured folder when the application started.</summary>
    Startup,
}

/// <summary>Supported formats of legacy data.</summary>
public enum LegacySourceFormat
{
    /// <summary>The Microsoft Access database of the old application.</summary>
    AccessDatabase,

    /// <summary>SQL scripts with INSERT statements exported from the old application.</summary>
    SqlScripts,
}

/// <summary>Outcomes of a legacy migration run.</summary>
public enum LegacyMigrationStatus
{
    /// <summary>Every legacy record was taken over without any issue.</summary>
    Completed,

    /// <summary>The run finished, but some records were skipped or adjusted; see the issues.</summary>
    CompletedWithIssues,

    /// <summary>The run could not be carried out and nothing was saved.</summary>
    Failed,
}
