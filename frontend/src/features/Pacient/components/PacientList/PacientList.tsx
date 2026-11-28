import { DataTableSkeleton, Stack } from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import type { SerieListItem } from '../../../../api/serie';
import type { PagedResult } from '../../../../api/types';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import type { SeriePaging } from '../../../Serie/utils/serieFilters';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import { PacientFilters } from './PacientFilters';
import styles from './PacientList.module.scss';
import { PacientTable } from './PacientTable';

const SKELETON_COLUMN_COUNT = 8;
const PAGE_SIZES = [25, 50, 100];

type PacientListProps = {
  filters: PacientFilterValues;
  paging: SeriePaging;
  fyzici: Array<Uzivatel>;
  lekari: Array<Uzivatel>;
  result: PagedResult<SerieListItem> | undefined;
  selectedPacientId: number | undefined;
  hasLoadError: boolean;
  onFiltersChange: (filters: PacientFilterValues) => void;
  onFiltersClear: () => void;
  onPagingChange: (paging: SeriePaging) => void;
  onCreate: () => void;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const PacientList: React.FC<PacientListProps> = ({
  filters,
  paging,
  fyzici,
  lekari,
  result,
  selectedPacientId,
  hasLoadError,
  onFiltersChange,
  onFiltersClear,
  onPagingChange,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = usePacientTranslation();

  return (
    <Stack gap={5} className={styles.list}>
      <PacientFilters
        values={filters}
        fyzici={fyzici}
        lekari={lekari}
        onChange={onFiltersChange}
        onClear={onFiltersClear}
      />
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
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
          <PacientTable
            series={result.items}
            totalCount={result.totalCount}
            selectedPacientId={selectedPacientId}
            search={filters.search}
            onSearchChange={(search) => onFiltersChange({ ...filters, search })}
            onCreate={onCreate}
            onOpen={onOpen}
            onToggleStatus={onToggleStatus}
          />
          <TablePagination
            page={paging.page}
            pageSize={paging.pageSize}
            pageSizes={PAGE_SIZES}
            totalItems={result.totalCount}
            onChange={onPagingChange}
          />
        </>
      )}
    </Stack>
  );
};
