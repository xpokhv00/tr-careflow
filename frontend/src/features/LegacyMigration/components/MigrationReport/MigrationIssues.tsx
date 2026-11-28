import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { SegmentedButton } from '@ui5/webcomponents-react/SegmentedButton';
import { SegmentedButtonItem } from '@ui5/webcomponents-react/SegmentedButtonItem';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import { useMemo, useState } from 'react';
import type { LegacyMigrationIssue } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import { SPACE } from '../../../../shared/utils/space';
import {
  parseIssueSeverityFilter,
  toIssueRows,
} from '../../utils/migrationReport';
import {
  ALL_SEVERITIES,
  countIssues,
  filterIssues,
} from '../../utils/migrationRun';
import type { IssueSeverityFilter } from '../../utils/migrationRun';
import { MigrationIssuesTable } from './MigrationIssuesTable';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };

type MigrationIssuesProps = {
  issues: Array<LegacyMigrationIssue>;
};

export const MigrationIssues: React.FC<MigrationIssuesProps> = ({ issues }) => {
  const { t } = useLegacyMigrationTranslation();
  const [filter, setFilter] = useState<IssueSeverityFilter>(ALL_SEVERITIES);
  const [requestedPaging, setRequestedPaging] = useState(DEFAULT_PAGING);
  const errorCount = countIssues(issues, 'Error');
  const warningCount = countIssues(issues, 'Warning');
  const filteredCount = filterIssues(issues, filter).length;
  const { page, pageSize } = clampPaging(requestedPaging, filteredCount);
  // DataTable needs the same `rows` array on every render.
  const pageRows = useMemo(
    () =>
      getPageItems(filterIssues(toIssueRows(issues), filter), {
        page,
        pageSize,
      }),
    [issues, filter, page, pageSize]
  );

  const handleFilterChange = (value: string | undefined): void => {
    setFilter(parseIssueSeverityFilter(value));
    setRequestedPaging({ ...requestedPaging, page: DEFAULT_PAGING.page });
  };

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.small}>
        <Title level="H4" size="H6">
          {t('IssuesTitle')}
        </Title>
        <Text>{t('IssuesWithCount', { count: issues.length })}</Text>
        {errorCount > 0 && warningCount > 0 && (
          <SegmentedButton
            accessibleName={t('IssueFilter')}
            onSelectionChange={({ detail }) =>
              handleFilterChange(detail.selectedItems[0]?.dataset.value)
            }
          >
            <SegmentedButtonItem
              data-value={ALL_SEVERITIES}
              selected={filter === ALL_SEVERITIES}
            >
              {t('IssueFilterAll', { count: issues.length })}
            </SegmentedButtonItem>
            <SegmentedButtonItem
              data-value="Error"
              selected={filter === 'Error'}
            >
              {t('IssueFilterErrors', { count: errorCount })}
            </SegmentedButtonItem>
            <SegmentedButtonItem
              data-value="Warning"
              selected={filter === 'Warning'}
            >
              {t('IssueFilterWarnings', { count: warningCount })}
            </SegmentedButtonItem>
          </SegmentedButton>
        )}
      </FlexBox>
      <MigrationIssuesTable issues={pageRows} />
      {filteredCount > DEFAULT_PAGING.pageSize && (
        <TablePagination
          page={page}
          pageSize={pageSize}
          totalItems={filteredCount}
          onChange={setRequestedPaging}
        />
      )}
    </FlexBox>
  );
};
