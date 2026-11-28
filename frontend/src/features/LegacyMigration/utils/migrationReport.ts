import type {
  LegacyEntitySummary,
  LegacyEntityType,
  LegacyMigrationIssue,
} from '../../../api/legacyMigration';
import { ALL_SEVERITIES, getRunTotals } from './migrationRun';
import type { IssueSeverityFilter, RunTotals } from './migrationRun';

const TOTAL_ROW_ID = 'total';

const ISSUE_SEVERITY_FILTERS = [
  ALL_SEVERITIES,
  'Error',
  'Warning',
] as const satisfies ReadonlyArray<IssueSeverityFilter>;

export type EntityRow = RunTotals & {
  id: string;
  entity: LegacyEntityType | undefined;
};

export type IssueRow = LegacyMigrationIssue & {
  id: string;
};

export function toEntityRows(
  entities: Array<LegacyEntitySummary>
): Array<EntityRow> {
  return [
    ...entities.map((summary) => ({ ...summary, id: summary.entity })),
    { ...getRunTotals(entities), id: TOTAL_ROW_ID, entity: undefined },
  ];
}

export function toIssueRows(
  issues: Array<LegacyMigrationIssue>
): Array<IssueRow> {
  return issues.map((issue, index) => ({ ...issue, id: String(index) }));
}

export function parseIssueSeverityFilter(
  value: string | undefined
): IssueSeverityFilter {
  return (
    ISSUE_SEVERITY_FILTERS.find((filter) => filter === value) ?? ALL_SEVERITIES
  );
}
