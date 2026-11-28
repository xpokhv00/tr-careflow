import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useKurzList } from '../../../../api/kurz';
import { usePacientDetail } from '../../../../api/pacient';
import { usePacientEditLock } from '../../../../api/pacientEditLock';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { SerieDetailFrame } from '../../../Serie/components/SerieDetail/SerieDetailFrame';
import { getNextSerieName } from '../../../Serie/utils/suggestedNames';
import { PacientSerieCreateModalContainer } from '../PacientSerieCreateModal/PacientSerieCreateModalContainer';
import { PacientDetail } from './PacientDetail';
import styles from './PacientDetail.module.css';

const NO_SERIE_ID = 0;

type NewSerieDraft = {
  suggestedName: string | undefined;
};

type PacientDetailContainerProps = {
  pacientId: number;
  onClose: () => void;
};

export const PacientDetailContainer: React.FC<PacientDetailContainerProps> = ({
  pacientId,
  onClose,
}) => {
  const { t } = usePacientTranslation();
  const navigate = useNavigate();
  const [newSerieDraft, setNewSerieDraft] = useState<NewSerieDraft>();
  const [expandedSerieId, setExpandedSerieId] = useState<number>();
  const pacientDetail = usePacientDetail(pacientId);
  const editLock = usePacientEditLock();
  const expandedKurzy = useKurzList(expandedSerieId ?? NO_SERIE_ID, false);
  const pacient = pacientDetail.data;

  if (pacientDetail.isLoading) {
    return (
      <SerieDetailFrame onClose={onClose}>
        <LoadingIndicator />
      </SerieDetailFrame>
    );
  }

  if (!pacient) {
    return (
      <SerieDetailFrame onClose={onClose}>
        <div className={styles.message}>
          <ErrorNotification title={t('PacientNotFound')} />
        </div>
      </SerieDetailFrame>
    );
  }

  const openCreateSerie = async (): Promise<void> => {
    const isLocked = await editLock.acquire(pacient.pacientID, {
      onLost: () => setNewSerieDraft(undefined),
    });
    if (!isLocked) {
      return;
    }
    const refreshed = await pacientDetail.refetch();
    setNewSerieDraft({
      suggestedName:
        refreshed.isError || !refreshed.data
          ? undefined
          : getNextSerieName(refreshed.data.serie),
    });
  };

  const closeCreateSerie = (): void => {
    setNewSerieDraft(undefined);
    void editLock.release();
  };

  return (
    <>
      <PacientDetail
        pacient={pacient}
        expandedSerieId={expandedSerieId}
        expandedKurzy={expandedKurzy.data}
        hasKurzyError={expandedKurzy.isError}
        lockFailure={editLock.failure}
        isCreateSerieDisabled={editLock.isAcquiring || editLock.isHeld}
        onClose={onClose}
        onCreateSerie={() => void openCreateSerie()}
        onToggleKurzy={({ serieID }) =>
          setExpandedSerieId((current) =>
            current === serieID ? undefined : serieID
          )
        }
      />
      {newSerieDraft && (
        <PacientSerieCreateModalContainer
          pacient={pacient}
          suggestedName={newSerieDraft.suggestedName}
          onCreated={({ serieID }) => {
            closeCreateSerie();
            void navigate(getSerieDetailPath(serieID));
          }}
          onClose={closeCreateSerie}
        />
      )}
    </>
  );
};
