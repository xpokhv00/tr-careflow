import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useUzivatele } from '../../../../api/codebooks';
import { useDownloadSerieExport } from '../../../../api/exports';
import type { SerieExportFormat } from '../../../../api/exports';
import { useSerieList } from '../../../../api/serie';
import type { SerieListItem } from '../../../../api/serie';
import { getSerieDetailPath } from '../../../../routes';
import { toIsoDate } from '../../../../shared/utils/date';
import { saveBlob } from '../../../../shared/utils/saveBlob';
import { useSerieStatusAction } from '../../hooks/useSerieStatusAction';
import {
  DEFAULT_SERIE_FILTERS,
  getArchivovanoFilter,
  toSerieListParams,
} from '../../utils/serieFilters';
import type { SerieFilterValues, SeriePaging } from '../../utils/serieFilters';
import { SerieCreateModalContainer } from '../SerieCreateModal/SerieCreateModalContainer';
import { SerieStatusModal } from '../SerieStatusModal/SerieStatusModal';
import { SerieList } from './SerieList';

const FIRST_PAGE = 1;
const DEFAULT_PAGING: SeriePaging = { page: FIRST_PAGE, pageSize: 20 };

type SerieListContainerProps = {
  selectedSerieId: number | undefined;
};

export const SerieListContainer: React.FC<SerieListContainerProps> = ({
  selectedSerieId,
}) => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<SerieFilterValues>(
    DEFAULT_SERIE_FILTERS
  );
  const [paging, setPaging] = useState(DEFAULT_PAGING);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const serieList = useSerieList(toSerieListParams(filters, paging));
  const fyzici = useUzivatele('Fyzik');
  const serieExport = useDownloadSerieExport();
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

  const handleFiltersChange = (nextFilters: SerieFilterValues): void => {
    setFilters(nextFilters);
    setPaging((current) => ({ ...current, page: FIRST_PAGE }));
  };

  const handleExport = (format: SerieExportFormat): void => {
    serieExport.mutate(format, {
      onSuccess: (blob) =>
        saveBlob(blob, `serie-export-${toIsoDate(new Date())}.${format}`),
    });
  };

  const openDetail = ({ serieID }: SerieListItem): void => {
    void navigate(getSerieDetailPath(serieID));
  };

  const handleCreated = (serie: SerieListItem): void => {
    setIsCreateOpen(false);
    openDetail(serie);
  };

  return (
    <>
      <SerieList
        filters={filters}
        paging={paging}
        fyzici={fyzici.data ?? []}
        result={serieList.data}
        selectedSerieId={selectedSerieId}
        today={new Date()}
        lockFailure={statusAction.lockFailure}
        hasLoadError={serieList.isError}
        hasExportError={serieExport.isError}
        isExporting={serieExport.isPending}
        onFiltersChange={handleFiltersChange}
        onFiltersClear={() => handleFiltersChange(DEFAULT_SERIE_FILTERS)}
        onPagingChange={setPaging}
        onExport={handleExport}
        onCreate={() => setIsCreateOpen(true)}
        onOpen={openDetail}
        onToggleStatus={(serie) => void statusAction.request(serie)}
      />
      {isCreateOpen && (
        <SerieCreateModalContainer
          onCreated={handleCreated}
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
