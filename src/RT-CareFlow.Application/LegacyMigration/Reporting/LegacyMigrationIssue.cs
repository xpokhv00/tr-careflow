namespace RT_CareFlow.Application.LegacyMigration.Reporting;

/// <summary>Kinds of records handled by the legacy migration, named after the tables they end up in.</summary>
public enum LegacyEntityType
{
    /// <summary>Treatment machine.</summary>
    Urychlovac,

    /// <summary>Irradiation technique.</summary>
    Technika,

    /// <summary>Anatomical location.</summary>
    Lokalita,

    /// <summary>Doctor or physicist.</summary>
    Uzivatel,

    /// <summary>Patient.</summary>
    Pacient,

    /// <summary>Treatment series.</summary>
    Serie,

    /// <summary>Course of a series.</summary>
    Kurz,
}

/// <summary>How serious a migration issue is.</summary>
public enum LegacyIssueSeverity
{
    /// <summary>The record was migrated, but a value had to be adjusted or was kept as it is.</summary>
    Warning,

    /// <summary>The record could not be migrated and was skipped.</summary>
    Error,
}

/// <summary>Stable identifiers of the problems the legacy migration can report.</summary>
public enum LegacyIssueCode
{
    /// <summary>The birth number is not made of exactly ten digits.</summary>
    InvalidBirthNumber,

    /// <summary>A mandatory value is empty.</summary>
    MissingRequiredValue,

    /// <summary>A record points to another record that does not exist; the link was left empty.</summary>
    MissingReference,

    /// <summary>The parent record does not exist or was skipped, so the record was skipped too.</summary>
    OrphanedRecord,

    /// <summary>Records of one patient disagree on the patient's name.</summary>
    NameMismatch,

    /// <summary>A text was longer than the target column and was shortened.</summary>
    ValueTruncated,

    /// <summary>The record already exists here with different values that the migration must not overwrite.</summary>
    KeptExistingValues,

    /// <summary>The same legacy identifier appears more than once; only the first record was used.</summary>
    DuplicateLegacyId,

    /// <summary>A value could not be converted to the expected type.</summary>
    InvalidValue,

    /// <summary>The source contains a table the migration does not know.</summary>
    UnknownTable,
}

/// <summary>One problem found while reading or migrating legacy data.</summary>
/// <param name="Severity">Whether the record was skipped or only adjusted.</param>
/// <param name="Code">Stable identifier of the kind of problem.</param>
/// <param name="Entity">Kind of the affected record, or the name of the source table when no kind applies.</param>
/// <param name="LegacyId">Identifier of the affected record in the legacy system.</param>
/// <param name="Message">Explanation shown to the operator.</param>
public sealed record LegacyMigrationIssue(
    LegacyIssueSeverity Severity,
    LegacyIssueCode Code,
    string Entity,
    string? LegacyId,
    string Message);
