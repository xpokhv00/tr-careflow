namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>Settings of the legacy data migration (configuration section <c>LegacyMigration</c>).</summary>
public sealed class LegacyMigrationOptions
{
    /// <summary>Name of the configuration section.</summary>
    public const string SectionName = "LegacyMigration";

    /// <summary>
    /// Gets or sets the time zone the legacy system stored its timestamps in.
    /// Timestamps are converted from it to UTC, which is what this system stores.
    /// </summary>
    public string SourceTimeZone { get; set; } = "Europe/Prague";

    /// <summary>Gets or sets the settings of the migration performed when the application starts.</summary>
    public LegacyStartupMigrationOptions Startup { get; set; } = new();
}

/// <summary>Settings of the migration performed when the application starts.</summary>
public sealed class LegacyStartupMigrationOptions
{
    /// <summary>Gets or sets a value indicating whether legacy files found at startup are migrated automatically.</summary>
    public bool Enabled { get; set; } = true;

    /// <summary>
    /// Gets or sets the folder searched for legacy files. A relative path is resolved against the application folder.
    /// </summary>
    public string SourceFolder { get; set; } = "LegacyData";
}
