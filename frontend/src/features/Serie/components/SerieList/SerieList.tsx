import { DataTableSkeleton, Stack } from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import type { SerieExportFormat } from '../../../../api/exports';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieListItem } from '../../../../api/serie';
import type { PagedResult } from '../../../../api/types';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
import type { SerieFilterValues, SeriePaging } from '../../utils/serieFilters';
import { SerieFilters } from './SerieFilters';
import styles from './SerieList.module.scss';
import { SerieTable } from './SerieTable';

const SKELETON_COLUMN_COUNT = 8;

type SerieListProps = {
  filters: SerieFilterValues;
  paging: SeriePaging;
  fyzici: Array<Uzivatel>;
  result: PagedResult<SerieListItem> | undefined;
  selectedSerieId: number | undefined;
  today: Date;
  lockFailure: PacientEditLockFailure | undefined;
  hasLoadError: boolean;
  hasExportError: boolean;
  isExporting: boolean;
  onFiltersChange: (filters: SerieFilterValues) => void;
  onFiltersClear: () => void;
  onPagingChange: (paging: SeriePaging) => void;
  onExport: (format: SerieExportFormat) => void;
  onCreate: () => void;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const SerieList: React.FC<SerieListProps> = ({
  filters,
  paging,
  fyzici,
  result,
  selectedSerieId,
  today,
  lockFailure,
  hasLoadError,
  hasExportError,
  isExporting,
  onFiltersChange,
  onFiltersClear,
  onPagingChange,
  onExport,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();

  return (
    <Stack gap={5} className={styles.list}>
      <SerieFilters
        values={filters}
        fyzici={fyzici}
        onChange={onFiltersChange}
        onClear={onFiltersClear}
      />
      {lockFailure && <PacientEditLockNotification failure={lockFailure} />}
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {hasExportError && <ErrorNotification title={t('ExportFailed')} />}
      {!result && !hasLoadError && (
        <DataTableSkeleton
          aria-label={t('Loading')}
          columnCount={SKELETON_COLUMN_COUNT}
          showHeader={false}
          showToolbar={false}
        />
      )}
      {result && (
        <>
          <SerieTable
            series={result.items}
            totalCount={result.totalCount}
            selectedSerieId={selectedSerieId}
            today={today}
            search={filters.search}
            isExporting={isExporting}
            onSearchChange={(search) => onFiltersChange({ ...filters, search })}
            onExport={onExport}
            onCreate={onCreate}
            onOpen={onOpen}
            onToggleStatus={onToggleStatus}
          />
          <TablePagination
            page={paging.page}
            pageSize={paging.pageSize}
            totalItems={result.totalCount}
            onChange={onPagingChange}
          />
        </>
      )}
    </Stack>
  );
};
