import type {
  LegacyEntitySummary,
  LegacyIssueSeverity,
  LegacyMigrationIssue,
} from '../../../api/legacyMigration';

export const ALL_SEVERITIES = 'all';

export type RunTotals = Omit<LegacyEntitySummary, 'entity'>;

export type IssueSeverityFilter = LegacyIssueSeverity | typeof ALL_SEVERITIES;

export function getRunTotals(entities: Array<LegacyEntitySummary>): RunTotals {
  return entities.reduce<RunTotals>(
    (totals, entity) => ({
      read: totals.read + entity.read,
      created: totals.created + entity.created,
      updated: totals.updated + entity.updated,
      unchanged: totals.unchanged + entity.unchanged,
      skipped: totals.skipped + entity.skipped,
    }),
    { read: 0, created: 0, updated: 0, unchanged: 0, skipped: 0 }
  );
}

export function countIssues(
  issues: Array<LegacyMigrationIssue>,
  severity: LegacyIssueSeverity
): number {
  return issues.filter((issue) => issue.severity === severity).length;
}

export function filterIssues<
  Issue extends Pick<LegacyMigrationIssue, 'severity'>,
>(issues: Array<Issue>, filter: IssueSeverityFilter): Array<Issue> {
  return filter === ALL_SEVERITIES
    ? issues
    : issues.filter((issue) => issue.severity === filter);
}
