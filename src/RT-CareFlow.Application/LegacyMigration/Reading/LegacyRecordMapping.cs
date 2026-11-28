using RT_CareFlow.Application.LegacyMigration.Reporting;

namespace RT_CareFlow.Application.LegacyMigration.Reading;

/// <summary>Shared plumbing for turning rows of a legacy table into records of the common dataset.</summary>
internal static class LegacyRecordMapping
{
    /// <summary>
    /// Maps every row; a row without an identifier or with a value of the wrong type is reported and left out.
    /// </summary>
    public static List<TItem> MapAll<TItem>(
        IEnumerable<LegacyRecord> records,
        string idColumn,
        LegacyEntityType entity,
        ICollection<LegacyMigrationIssue> issues,
        Func<LegacyRecord, int, TItem> map)
    {
        var items = new List<TItem>();
        foreach (LegacyRecord record in records)
        {
            try
            {
                if (record.GetInt(idColumn) is not int id)
                {
                    issues.Add(Error(entity, null, LegacyIssueCode.MissingRequiredValue,
                        $"Záznam v tabulce {record.Table} nemá vyplněný identifikátor {idColumn} a byl přeskočen."));
                    continue;
                }

                items.Add(map(record, id));
            }
            catch (Exception exception) when (exception is FormatException or OverflowException)
            {
                issues.Add(Error(entity, record.GetText(idColumn), LegacyIssueCode.InvalidValue,
                    $"{exception.Message} Záznam byl přeskočen."));
            }
        }

        return items;
    }

    private static LegacyMigrationIssue Error(LegacyEntityType entity, string? legacyId, LegacyIssueCode code, string message) =>
        new(LegacyIssueSeverity.Error, code, entity.ToString(), legacyId, message);
}
