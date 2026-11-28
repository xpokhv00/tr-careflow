import { SkeletonText } from '@carbon/react';
import { useState } from 'react';
import { useSerieDetail } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { useSerieStatusAction } from '../../hooks/useSerieStatusAction';
import { KurzyEditorContainer } from '../KurzyEditor/KurzyEditorContainer';
import { SerieEditModalContainer } from '../SerieEditModal/SerieEditModalContainer';
import { SerieStatusModal } from '../SerieStatusModal/SerieStatusModal';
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

  return (
    <>
      <SerieDetail
        serie={serie}
        kurzy={<KurzyEditorContainer serieId={serieId} />}
        onClose={onClose}
        onEdit={() => setIsEditOpen(true)}
        onToggleStatus={() => statusAction.request(serie)}
      />
      {isEditOpen && (
        <SerieEditModalContainer
          serie={serie}
          onClose={() => setIsEditOpen(false)}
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
