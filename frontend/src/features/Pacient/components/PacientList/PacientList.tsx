import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Title } from '@ui5/webcomponents-react/Title';
import type { Uzivatel } from '../../../../api/codebooks';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieListItem } from '../../../../api/serie';
import type { PagedResult } from '../../../../api/types';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { SPACE } from '../../../../shared/utils/space';
import type { SeriePaging } from '../../../Serie/utils/serieFilters';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import { PacientEditLockNotification } from '../PacientEditLockNotification/PacientEditLockNotification';
import { PacientFilters } from './PacientFilters';
import styles from './PacientList.module.css';
import { PacientTable } from './PacientTable';

const PAGE_SIZES = [25, 50, 100];

type PacientListProps = {
  filters: PacientFilterValues;
  paging: SeriePaging;
  fyzici: Array<Uzivatel>;
  lekari: Array<Uzivatel>;
  result: PagedResult<SerieListItem> | undefined;
  selectedPacientId: number | undefined;
  lockFailure: PacientEditLockFailure | undefined;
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
  lockFailure,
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
    <div className={styles.list}>
      <div className={styles.header}>
        <Title level="H1" size="H4">
          {t('PacientListTitle')}
        </Title>
        <PacientFilters
          values={filters}
          fyzici={fyzici}
          lekari={lekari}
          onChange={onFiltersChange}
          onClear={onFiltersClear}
        />
      </div>
      <div className={styles.content}>
        {(lockFailure || hasLoadError) && (
          <FlexBox
            className={styles.notifications}
            direction="Column"
            gap={SPACE.tiny}
          >
            {lockFailure && (
              <PacientEditLockNotification failure={lockFailure} />
            )}
            {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
          </FlexBox>
        )}
        {!result && !hasLoadError && <LoadingIndicator />}
        {result && (
          <>
            <PacientTable
              series={result.items}
              totalCount={result.totalCount}
              selectedPacientId={selectedPacientId}
              pageSize={paging.pageSize}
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
      </div>
    </div>
  );
};
