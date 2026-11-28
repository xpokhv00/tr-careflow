import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { Uzivatel } from '../../../../api/codebooks';
import type { SerieExportFormat } from '../../../../api/exports';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieListItem } from '../../../../api/serie';
import type { PagedResult } from '../../../../api/types';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { SPACE } from '../../../../shared/utils/space';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
import type { SerieFilterValues, SeriePaging } from '../../utils/serieFilters';
import { SerieFilters } from './SerieFilters';
import styles from './SerieList.module.css';
import { SerieTable } from './SerieTable';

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
  const hasNotification =
    lockFailure !== undefined || hasLoadError || hasExportError;

  return (
    <div className={styles.list}>
      <SerieFilters
        values={filters}
        fyzici={fyzici}
        onChange={onFiltersChange}
        onClear={onFiltersClear}
      />
      <div className={styles.content}>
        {hasNotification && (
          <FlexBox
            className={styles.notifications}
            direction="Column"
            gap={SPACE.tiny}
          >
            {lockFailure && (
              <PacientEditLockNotification failure={lockFailure} />
            )}
            {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
            {hasExportError && <ErrorNotification title={t('ExportFailed')} />}
          </FlexBox>
        )}
        {!result && !hasLoadError && <LoadingIndicator />}
        {result && (
          <>
            <SerieTable
              series={result.items}
              totalCount={result.totalCount}
              selectedSerieId={selectedSerieId}
              today={today}
              pageSize={paging.pageSize}
              isExporting={isExporting}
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
      </div>
    </div>
  );
};
