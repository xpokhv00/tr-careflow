import { Modal } from '@carbon/react';
import { Trans } from 'react-i18next';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';

type SerieStatusModalProps = {
  serie: SerieListItem;
  isPending: boolean;
  hasError: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export const SerieStatusModal: React.FC<SerieStatusModalProps> = ({
  serie,
  isPending,
  hasError,
  onConfirm,
  onCancel,
}) => {
  const { t } = useSerieTranslation();
  const values = { name: serie.name, pacient: serie.pacientFullName };

  return (
    <Modal
      open
      size="sm"
      modalHeading={serie.archivovano ? t('RestoreSerie') : t('ArchiveSerie')}
      primaryButtonText={serie.archivovano ? t('Restore') : t('Archive')}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isPending ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={onConfirm}
      onRequestClose={onCancel}
    >
      <p>
        {serie.archivovano ? (
          <Trans t={t} i18nKey="RestoreSerieConfirmation" values={values} />
        ) : (
          <Trans t={t} i18nKey="ArchiveSerieConfirmation" values={values} />
        )}
      </p>
      {hasError && <ErrorNotification title={t('StatusChangeFailed')} />}
    </Modal>
  );
};
