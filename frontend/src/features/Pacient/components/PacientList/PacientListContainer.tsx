import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useUzivatele } from '../../../../api/codebooks';
import { useSerieList } from '../../../../api/serie';
import { getPacientDetailPath } from '../../../../routes';
import { SerieStatusModal } from '../../../Serie/components/SerieStatusModal/SerieStatusModal';
import { useSerieStatusAction } from '../../../Serie/hooks/useSerieStatusAction';
import { getArchivovanoFilter } from '../../../Serie/utils/serieFilters';
import type { SeriePaging } from '../../../Serie/utils/serieFilters';
import {
  DEFAULT_PACIENT_FILTERS,
  toPacientListParams,
} from '../../utils/pacientFilters';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import { PacientCreateModalContainer } from '../PacientCreateModal/PacientCreateModalContainer';
import { PacientList } from './PacientList';

const FIRST_PAGE = 1;
const DEFAULT_PAGING: SeriePaging = { page: FIRST_PAGE, pageSize: 25 };

type PacientListContainerProps = {
  selectedPacientId: number | undefined;
};

export const PacientListContainer: React.FC<PacientListContainerProps> = ({
  selectedPacientId,
}) => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<PacientFilterValues>(
    DEFAULT_PACIENT_FILTERS
  );
  const [paging, setPaging] = useState(DEFAULT_PAGING);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const serieList = useSerieList(toPacientListParams(filters, paging));
  const fyzici = useUzivatele('Fyzik');
  const lekari = useUzivatele('Lekar');
  const statusAction = useSerieStatusAction((serie) => {
    const leavesTheList =
      getArchivovanoFilter(filters.stav) === serie.archivovano;
    if (leavesTheList && serieList.data?.items.length === 1) {
      setPaging((current) => ({
        ...current,
        page: Math.max(FIRST_PAGE, current.page - 1),
      }));
    }
  });

  const handleFiltersChange = (nextFilters: PacientFilterValues): void => {
    setFilters(nextFilters);
    setPaging((current) => ({ ...current, page: FIRST_PAGE }));
  };

  const openDetail = (pacientId: number): void => {
    void navigate(getPacientDetailPath(pacientId));
  };

  return (
    <>
      <PacientList
        filters={filters}
        paging={paging}
        fyzici={fyzici.data ?? []}
        lekari={lekari.data ?? []}
        result={serieList.data}
        selectedPacientId={selectedPacientId}
        lockFailure={statusAction.lockFailure}
        hasLoadError={serieList.isError}
        onFiltersChange={handleFiltersChange}
        onFiltersClear={() => handleFiltersChange(DEFAULT_PACIENT_FILTERS)}
        onPagingChange={setPaging}
        onCreate={() => setIsCreateOpen(true)}
        onOpen={({ pacientID }) => openDetail(pacientID)}
        onToggleStatus={(serie) => void statusAction.request(serie)}
      />
      {isCreateOpen && (
        <PacientCreateModalContainer
          onCreated={({ pacientID }) => {
            setIsCreateOpen(false);
            openDetail(pacientID);
          }}
          onClose={() => setIsCreateOpen(false)}
        />
      )}
      {statusAction.target && (
        <SerieStatusModal
          serie={statusAction.target}
          isPending={statusAction.isPending}
          hasError={statusAction.hasError}
          onConfirm={statusAction.confirm}
          onCancel={statusAction.cancel}
        />
      )}
    </>
  );
};
