import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo } from 'react';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import {
  localizeIssueCode,
  localizeIssueEntity,
  localizeIssueSeverity,
} from '../../utils/localizeLegacyMigration';
import type { IssueRow } from '../../utils/migrationReport';
import { IssueSeverityStatus } from './IssueSeverityStatus';

const MESSAGE_MAX_LINES = 2;

type MigrationIssuesTableProps = {
  issues: Array<IssueRow>;
};

export const MigrationIssuesTable: React.FC<MigrationIssuesTableProps> = ({
  issues,
}) => {
  const { t } = useLegacyMigrationTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<IssueRow>>>(
    () => [
      {
        id: 'severity',
        header: t('ColumnSeverity'),
        getValue: (issue) => localizeIssueSeverity(issue.severity),
        renderCell: (issue) => (
          <IssueSeverityStatus severity={issue.severity} />
        ),
        width: 130,
        isSortable: false,
      },
      {
        id: 'entity',
        header: t('ColumnIssueEntity'),
        getValue: (issue) => localizeIssueEntity(issue.entity),
        width: 150,
        isSortable: false,
      },
      {
        id: 'legacyId',
        header: t('ColumnLegacyId'),
        getValue: (issue) => issue.legacyId,
        renderCell: (issue) => issue.legacyId ?? t('NoValue'),
        width: 110,
        isSortable: false,
      },
      {
        id: 'code',
        header: t('ColumnIssue'),
        getValue: (issue) => localizeIssueCode(issue.code),
        minWidth: 220,
        isSortable: false,
      },
      {
        id: 'message',
        header: t('ColumnMessage'),
        getValue: (issue) => issue.message,
        renderCell: (issue) => (
          <Text maxLines={MESSAGE_MAX_LINES}>{issue.message}</Text>
        ),
        minWidth: 360,
        isSortable: false,
      },
    ],
    [t]
  );

  return (
    <DataTable
      ariaLabel={t('IssuesTitle')}
      columns={columns}
      rows={issues}
      getRowId={getIssueRowId}
      emptyText={t('NoIssues')}
      maxVisibleRows={issues.length}
    />
  );
};

function getIssueRowId({ id }: IssueRow): string {
  return id;
}
