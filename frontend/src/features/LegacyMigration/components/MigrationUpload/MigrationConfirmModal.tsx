import { Modal, Stack } from '@carbon/react';
import { Trans } from 'react-i18next';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { getRunTotals } from '../../utils/migrationRun';

const FILE_SEPARATOR = ', ';

type MigrationConfirmModalProps = {
  checkedRun: LegacyMigrationRun;
  isMigrating: boolean;
  errorMessages: Array<string> | undefined;
  onConfirm: () => void;
  onCancel: () => void;
};

export const MigrationConfirmModal: React.FC<MigrationConfirmModalProps> = ({
  checkedRun,
  isMigrating,
  errorMessages,
  onConfirm,
  onCancel,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const { created, updated, skipped } = getRunTotals(checkedRun.entities);

  return (
    <Modal
      open
      size="sm"
      modalHeading={t('MigrateData')}
      primaryButtonText={t('MigrateData')}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isMigrating ? 'active' : 'inactive'}
      loadingDescription={t('Migrating')}
      onRequestSubmit={onConfirm}
      onRequestClose={onCancel}
    >
      <Stack gap={5}>
        <p>
          <Trans
            t={t}
            i18nKey="ConfirmMigrationText"
            values={{ files: checkedRun.sourceFiles.join(FILE_SEPARATOR) }}
          />
        </p>
        <p>{t('ConfirmMigrationTotals', { created, updated, skipped })}</p>
        {errorMessages && (
          <ErrorNotification
            title={t('MigrationFailed')}
            messages={errorMessages}
          />
        )}
      </Stack>
    </Modal>
  );
};
