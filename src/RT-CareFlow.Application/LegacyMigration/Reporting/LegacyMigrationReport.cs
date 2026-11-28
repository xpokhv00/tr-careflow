namespace RT_CareFlow.Application.LegacyMigration.Reporting;

/// <summary>Counters of one kind of record within a migration run.</summary>
/// <param name="Entity">Kind of record.</param>
/// <param name="Read">Records found in the legacy data.</param>
/// <param name="Created">Records created in this system.</param>
/// <param name="Updated">Existing records brought up to date with the legacy data.</param>
/// <param name="Unchanged">Existing records that already matched the legacy data.</param>
/// <param name="Skipped">Records that were not migrated or were left as they are.</param>
public sealed record LegacyEntitySummary(
    LegacyEntityType Entity,
    int Read,
    int Created,
    int Updated,
    int Unchanged,
    int Skipped);

/// <summary>Collects the counters and issues of a migration run.</summary>
public sealed class LegacyMigrationReport
{
    private readonly Dictionary<LegacyEntityType, int[]> _counters = Enum.GetValues<LegacyEntityType>()
        .ToDictionary(entity => entity, _ => new int[CounterCount]);

    private readonly List<LegacyMigrationIssue> _issues = [];

    private const int CounterCount = 5;
    private const int ReadIndex = 0;
    private const int CreatedIndex = 1;
    private const int UpdatedIndex = 2;
    private const int UnchangedIndex = 3;
    private const int SkippedIndex = 4;

    /// <summary>Gets the issues reported so far, in the order they were found.</summary>
    public IReadOnlyList<LegacyMigrationIssue> Issues => _issues;

    /// <summary>Gets the counters of every kind of record, in migration order.</summary>
    public IReadOnlyList<LegacyEntitySummary> Entities => Enum.GetValues<LegacyEntityType>()
        .Select(entity => new LegacyEntitySummary(
            entity,
            _counters[entity][ReadIndex],
            _counters[entity][CreatedIndex],
            _counters[entity][UpdatedIndex],
            _counters[entity][UnchangedIndex],
            _counters[entity][SkippedIndex]))
        .ToList();

    /// <summary>Counts records found in the legacy data.</summary>
    /// <param name="entity">Kind of record.</param>
    /// <param name="count">Number of records.</param>
    public void CountRead(LegacyEntityType entity, int count) => _counters[entity][ReadIndex] += count;

    /// <summary>Counts one created record.</summary>
    /// <param name="entity">Kind of record.</param>
    public void CountCreated(LegacyEntityType entity) => _counters[entity][CreatedIndex]++;

    /// <summary>Counts one updated record.</summary>
    /// <param name="entity">Kind of record.</param>
    public void CountUpdated(LegacyEntityType entity) => _counters[entity][UpdatedIndex]++;

    /// <summary>Counts one record that needed no change.</summary>
    /// <param name="entity">Kind of record.</param>
    public void CountUnchanged(LegacyEntityType entity) => _counters[entity][UnchangedIndex]++;

    /// <summary>Counts one skipped record.</summary>
    /// <param name="entity">Kind of record.</param>
    public void CountSkipped(LegacyEntityType entity) => _counters[entity][SkippedIndex]++;

    /// <summary>Adds an issue found while reading the legacy data.</summary>
    /// <param name="issue">The issue.</param>
    public void AddIssue(LegacyMigrationIssue issue)
    {
        ArgumentNullException.ThrowIfNull(issue);
        _issues.Add(issue);
    }

    /// <summary>Reports a record that was migrated with an adjustment.</summary>
    /// <param name="entity">Kind of record.</param>
    /// <param name="legacyId">Identifier in the legacy system.</param>
    /// <param name="code">Kind of problem.</param>
    /// <param name="message">Explanation for the operator.</param>
    public void Warn(LegacyEntityType entity, int legacyId, LegacyIssueCode code, string message) =>
        _issues.Add(new LegacyMigrationIssue(LegacyIssueSeverity.Warning, code, entity.ToString(), ToText(legacyId), message));

    /// <summary>Reports a record that could not be migrated and counts it as skipped.</summary>
    /// <param name="entity">Kind of record.</param>
    /// <param name="legacyId">Identifier in the legacy system.</param>
    /// <param name="code">Kind of problem.</param>
    /// <param name="message">Explanation for the operator.</param>
    public void Reject(LegacyEntityType entity, int legacyId, LegacyIssueCode code, string message)
    {
        CountSkipped(entity);
        _issues.Add(new LegacyMigrationIssue(LegacyIssueSeverity.Error, code, entity.ToString(), ToText(legacyId), message));
    }

    private static string ToText(int legacyId) => legacyId.ToString(System.Globalization.CultureInfo.InvariantCulture);
}
