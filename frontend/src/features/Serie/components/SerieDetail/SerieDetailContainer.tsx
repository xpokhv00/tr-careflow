import { SkeletonText } from '@carbon/react';
import { useState } from 'react';
import { usePacientEditLock } from '../../../../api/pacientEditLock';
import { useSerieDetail } from '../../../../api/serie';
import type { SerieDetail as SerieDetailData } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { useSerieStatusAction } from '../../hooks/useSerieStatusAction';
import { KurzyEditorContainer } from '../KurzyEditor/KurzyEditorContainer';
import { SerieEditModalContainer } from '../SerieEditModal/SerieEditModalContainer';
import { SerieStatusModal } from '../SerieStatusModal/SerieStatusModal';
import { WorkflowStepperContainer } from '../WorkflowStepper/WorkflowStepperContainer';
import { SerieDetail } from './SerieDetail';
import styles from './SerieDetail.module.scss';

const SKELETON_LINE_COUNT = 8;

type SerieDetailContainerProps = {
  serieId: number;
  onClose: () => void;
};

export const SerieDetailContainer: React.FC<SerieDetailContainerProps> = ({
  serieId,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const serieDetail = useSerieDetail(serieId);
  const editLock = usePacientEditLock();
  const statusAction = useSerieStatusAction();
  const serie = serieDetail.data;

  if (serieDetail.isLoading) {
    return (
      <div className={styles.detail} aria-label={t('Loading')}>
        <SkeletonText heading />
        <SkeletonText paragraph lineCount={SKELETON_LINE_COUNT} />
      </div>
    );
  }

  if (!serie) {
    return (
      <div className={styles.detail}>
        <ErrorNotification title={t('SerieNotFound')} />
      </div>
    );
  }

  const refreshSerie = async (): Promise<SerieDetailData | undefined> => {
    const refreshed = await serieDetail.refetch();
    return refreshed.isError ? undefined : refreshed.data;
  };

  const openEdit = async (): Promise<void> => {
    const isLocked = await editLock.acquire(serie.pacientID, {
      onLost: () => setIsEditOpen(false),
    });
    if (!isLocked) {
      return;
    }
    if (await refreshSerie()) {
      setIsEditOpen(true);
    } else {
      void editLock.release();
    }
  };

  const closeEdit = (): void => {
    setIsEditOpen(false);
    void editLock.release();
  };

  return (
    <>
      <SerieDetail
        serie={serie}
        workflow={
          <WorkflowStepperContainer serie={serie} onRefresh={refreshSerie} />
        }
        kurzy={<KurzyEditorContainer serie={serie} />}
        lockFailure={editLock.failure ?? statusAction.lockFailure}
        hasRefreshError={serieDetail.isRefetchError}
        isEditDisabled={
          editLock.isAcquiring || editLock.isHeld || statusAction.isLocking
        }
        onClose={onClose}
        onEdit={() => void openEdit()}
        onToggleStatus={() => void statusAction.request(serie)}
      />
      {isEditOpen && (
        <SerieEditModalContainer serie={serie} onClose={closeEdit} />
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
