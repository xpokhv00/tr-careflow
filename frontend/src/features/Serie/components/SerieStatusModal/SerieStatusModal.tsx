import { Text } from '@ui5/webcomponents-react/Text';
import { Trans } from 'react-i18next';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';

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
    <FormDialog
      title={serie.archivovano ? t('RestoreSerie') : t('ArchiveSerie')}
      submitText={serie.archivovano ? t('Restore') : t('Archive')}
      isSubmitting={isPending}
      onSubmit={onConfirm}
      onClose={onCancel}
    >
      <Text>
        {serie.archivovano ? (
          <Trans t={t} i18nKey="RestoreSerieConfirmation" values={values} />
        ) : (
          <Trans t={t} i18nKey="ArchiveSerieConfirmation" values={values} />
        )}
      </Text>
      {hasError && <ErrorNotification title={t('StatusChangeFailed')} />}
    </FormDialog>
  );
};
