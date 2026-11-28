import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import { useMemo, useState } from 'react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { formatServerDateTime } from '../../../../shared/utils/date';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import { SPACE } from '../../../../shared/utils/space';
import {
  localizeMigrationSource,
  localizeMigrationStatus,
  localizeSourceFormat,
} from '../../utils/localizeLegacyMigration';
import { getRunTotals } from '../../utils/migrationRun';
import type { RunTotals } from '../../utils/migrationRun';
import { MigrationStatus } from '../MigrationReport/MigrationStatus';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };
const FILE_SEPARATOR = ', ';
const FILES_MAX_LINES = 2;
const COUNT_COLUMN_WIDTH_PX = 112;

type MigrationHistoryTableProps = {
  runs: Array<LegacyMigrationRun>;
  onOpen: (run: LegacyMigrationRun) => void;
};

export const MigrationHistoryTable: React.FC<MigrationHistoryTableProps> = ({
  runs,
  onOpen,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const [requestedPaging, setRequestedPaging] = useState(DEFAULT_PAGING);
  const { page, pageSize } = clampPaging(requestedPaging, runs.length);
  // DataTable needs the same `rows` and `columns` arrays on every render.
  const pageRuns = useMemo(
    () => getPageItems(runs, { page, pageSize }),
    [runs, page, pageSize]
  );
  const columns = useMemo<Array<DataTableColumn<LegacyMigrationRun>>>(() => {
    const formatStartedAt = (run: LegacyMigrationRun): string =>
      formatServerDateTime(run.startedAt) ?? t('NoValue');
    const toTotalColumn = (
      counter: keyof RunTotals,
      header: string
    ): DataTableColumn<LegacyMigrationRun> => ({
      id: counter,
      header,
      getValue: (run) => getRunTotals(run.entities)[counter],
      width: COUNT_COLUMN_WIDTH_PX,
      align: 'end',
      isSortable: false,
    });

    return [
      {
        id: 'startedAt',
        header: t('ColumnStartedAt'),
        getValue: (run) => run.startedAt,
        renderCell: formatStartedAt,
        width: 140,
        isSortable: false,
      },
      {
        id: 'startedBy',
        header: t('ColumnStartedBy'),
        getValue: (run) => run.startedBy,
        width: 100,
        isSortable: false,
      },
      {
        id: 'source',
        header: t('ColumnSource'),
        getValue: (run) => localizeMigrationSource(run.source),
        width: 140,
        isSortable: false,
      },
      {
        id: 'format',
        header: t('ColumnFormat'),
        getValue: (run) => localizeSourceFormat(run.sourceFormat),
        width: 140,
        isSortable: false,
      },
      {
        id: 'files',
        header: t('ColumnFiles'),
        getValue: (run) => run.sourceFiles.join(FILE_SEPARATOR),
        renderCell: (run) => (
          <Text maxLines={FILES_MAX_LINES}>
            {run.sourceFiles.join(FILE_SEPARATOR)}
          </Text>
        ),
        minWidth: 200,
        isSortable: false,
      },
      {
        id: 'status',
        header: t('ColumnStav'),
        getValue: (run) => localizeMigrationStatus(run.status),
        renderCell: (run) => <MigrationStatus status={run.status} />,
        width: 190,
        isSortable: false,
      },
      toTotalColumn('created', t('ColumnCreated')),
      toTotalColumn('updated', t('ColumnUpdated')),
      toTotalColumn('unchanged', t('ColumnUnchanged')),
      toTotalColumn('skipped', t('ColumnSkipped')),
      {
        id: 'issues',
        header: t('ColumnIssues'),
        getValue: (run) => run.issues.length,
        width: COUNT_COLUMN_WIDTH_PX,
        align: 'end',
        isSortable: false,
      },
      {
        id: 'actions',
        header: t('ColumnActions'),
        getValue: () => undefined,
        renderCell: (run) => (
          <Button
            design="Transparent"
            accessibleName={t('ShowReportOf', { date: formatStartedAt(run) })}
            onClick={() => onOpen(run)}
          >
            {t('ShowReport')}
          </Button>
        ),
        width: 160,
        isSortable: false,
      },
    ];
  }, [t, onOpen]);

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <FlexBox alignItems="Baseline" wrap="Wrap" gap={SPACE.small}>
        <Title level="H2" size="H5">
          {t('HistoryTitle')}
        </Title>
        <Text>{t('RunsWithCount', { count: runs.length })}</Text>
      </FlexBox>
      <DataTable
        ariaLabel={t('HistoryTitle')}
        columns={columns}
        rows={pageRuns}
        getRowId={getRunId}
        emptyText={t('NoRuns')}
        maxVisibleRows={pageRuns.length}
      />
      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={runs.length}
        onChange={setRequestedPaging}
      />
    </FlexBox>
  );
};

function getRunId({
  legacyMigrationRunID,
  startedAt,
}: LegacyMigrationRun): string {
  return String(legacyMigrationRunID ?? startedAt);
}
