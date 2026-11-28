import { ContentSwitcher, Stack, Switch } from '@carbon/react';
import { useState } from 'react';
import type { LegacyMigrationIssue } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import {
  ALL_SEVERITIES,
  countIssues,
  filterIssues,
} from '../../utils/migrationRun';
import type { IssueSeverityFilter } from '../../utils/migrationRun';
import { MigrationIssuesTable } from './MigrationIssuesTable';
import styles from './MigrationReport.module.scss';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };
const SEVERITY_FILTERS = [
  ALL_SEVERITIES,
  'Error',
  'Warning',
] as const satisfies ReadonlyArray<IssueSeverityFilter>;

type MigrationIssuesProps = {
  issues: Array<LegacyMigrationIssue>;
};

export const MigrationIssues: React.FC<MigrationIssuesProps> = ({ issues }) => {
  const { t } = useLegacyMigrationTranslation();
  const [filter, setFilter] = useState<IssueSeverityFilter>(ALL_SEVERITIES);
  const [requestedPaging, setRequestedPaging] = useState(DEFAULT_PAGING);
  const errorCount = countIssues(issues, 'Error');
  const warningCount = countIssues(issues, 'Warning');
  const filteredIssues = filterIssues(issues, filter);
  const paging = clampPaging(requestedPaging, filteredIssues.length);

  const handleFilterChange = (index: number | undefined): void => {
    setFilter(SEVERITY_FILTERS[index ?? 0] ?? ALL_SEVERITIES);
    setRequestedPaging({ ...requestedPaging, page: DEFAULT_PAGING.page });
  };

  return (
    <Stack gap={5}>
      {errorCount > 0 && warningCount > 0 && (
        <div className={styles.filter}>
          <ContentSwitcher
            size="sm"
            aria-label={t('IssueFilter')}
            selectedIndex={SEVERITY_FILTERS.indexOf(filter)}
            onChange={({ index }) => handleFilterChange(index)}
          >
            <Switch
              name={ALL_SEVERITIES}
              text={t('IssueFilterAll', { count: issues.length })}
            />
            <Switch
              name="Error"
              text={t('IssueFilterErrors', { count: errorCount })}
            />
            <Switch
              name="Warning"
              text={t('IssueFilterWarnings', { count: warningCount })}
            />
          </ContentSwitcher>
        </div>
      )}
      <div>
        <MigrationIssuesTable
          issues={getPageItems(filteredIssues, paging)}
          totalCount={issues.length}
        />
        {filteredIssues.length > DEFAULT_PAGING.pageSize && (
          <TablePagination
            page={paging.page}
            pageSize={paging.pageSize}
            totalItems={filteredIssues.length}
            onChange={setRequestedPaging}
          />
        )}
      </div>
    </Stack>
  );
};
