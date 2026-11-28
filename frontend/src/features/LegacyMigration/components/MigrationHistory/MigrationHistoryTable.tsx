import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import { useState } from 'react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import { MigrationHistoryRow } from './MigrationHistoryRow';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };
const COLUMN_COUNT = 12;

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
  const paging = clampPaging(requestedPaging, runs.length);

  return (
    <div>
      <TableContainer
        title={t('HistoryTitle')}
        description={t('RunsWithCount', { count: runs.length })}
      >
        <Table size="md" aria-label={t('HistoryTitle')}>
          <TableHead>
            <TableRow>
              <TableHeader>{t('ColumnStartedAt')}</TableHeader>
              <TableHeader>{t('ColumnStartedBy')}</TableHeader>
              <TableHeader>{t('ColumnSource')}</TableHeader>
              <TableHeader>{t('ColumnFormat')}</TableHeader>
              <TableHeader>{t('ColumnFiles')}</TableHeader>
              <TableHeader>{t('ColumnStav')}</TableHeader>
              <TableHeader>{t('ColumnCreated')}</TableHeader>
              <TableHeader>{t('ColumnUpdated')}</TableHeader>
              <TableHeader>{t('ColumnUnchanged')}</TableHeader>
              <TableHeader>{t('ColumnSkipped')}</TableHeader>
              <TableHeader>{t('ColumnIssues')}</TableHeader>
              <TableHeader>{t('ColumnActions')}</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {runs.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMN_COUNT}>{t('NoRuns')}</TableCell>
              </TableRow>
            )}
            {getPageItems(runs, paging).map((run) => (
              <MigrationHistoryRow
                key={run.legacyMigrationRunID ?? run.startedAt}
                run={run}
                onOpen={onOpen}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        page={paging.page}
        pageSize={paging.pageSize}
        totalItems={runs.length}
        onChange={setRequestedPaging}
      />
    </div>
  );
};
