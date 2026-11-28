import { SkeletonText } from '@carbon/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useKurzList } from '../../../../api/kurz';
import { usePacientDetail } from '../../../../api/pacient';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { PacientSerieCreateModalContainer } from '../PacientSerieCreateModal/PacientSerieCreateModalContainer';
import { PacientDetail } from './PacientDetail';
import styles from './PacientDetail.module.scss';

const SKELETON_LINE_COUNT = 6;
const NO_SERIE_ID = 0;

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
  const [isCreateSerieOpen, setIsCreateSerieOpen] = useState(false);
  const [expandedSerieId, setExpandedSerieId] = useState<number>();
  const pacientDetail = usePacientDetail(pacientId);
  const expandedKurzy = useKurzList(expandedSerieId ?? NO_SERIE_ID, false);
  const pacient = pacientDetail.data;

  if (pacientDetail.isLoading) {
    return (
      <div className={styles.detail} aria-label={t('Loading')}>
        <SkeletonText heading />
        <SkeletonText paragraph lineCount={SKELETON_LINE_COUNT} />
      </div>
    );
  }

  if (!pacient) {
    return (
      <div className={styles.detail}>
        <ErrorNotification title={t('PacientNotFound')} />
      </div>
    );
  }

  return (
    <>
      <PacientDetail
        pacient={pacient}
        expandedSerieId={expandedSerieId}
        expandedKurzy={expandedKurzy.data}
        hasKurzyError={expandedKurzy.isError}
        onClose={onClose}
        onCreateSerie={() => setIsCreateSerieOpen(true)}
        onToggleKurzy={({ serieID }) =>
          setExpandedSerieId((current) =>
            current === serieID ? undefined : serieID
          )
        }
      />
      {isCreateSerieOpen && (
        <PacientSerieCreateModalContainer
          pacient={pacient}
          onCreated={({ serieID }) =>
            void navigate(getSerieDetailPath(serieID))
          }
          onClose={() => setIsCreateSerieOpen(false)}
        />
      )}
    </>
  );
};
