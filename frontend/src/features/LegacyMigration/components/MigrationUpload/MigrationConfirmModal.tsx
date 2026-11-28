import { Bar } from '@ui5/webcomponents-react/Bar';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Text } from '@ui5/webcomponents-react/Text';
import { Trans } from 'react-i18next';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { getRunTotals } from '../../utils/migrationRun';
import styles from './MigrationConfirmModal.module.css';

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
    <Dialog
      open
      headerText={t('MigrateData')}
      footer={
        <Bar
          design="Footer"
          endContent={
            <>
              <Button onClick={onCancel}>{t('Cancel')}</Button>
              <Button
                design="Emphasized"
                disabled={isMigrating}
                onClick={onConfirm}
              >
                {isMigrating ? t('Migrating') : t('MigrateData')}
              </Button>
            </>
          }
        />
      }
      onClose={onCancel}
    >
      <FlexBox className={styles.content} direction="Column" gap={SPACE.tiny}>
        <Text>
          <Trans
            t={t}
            i18nKey="ConfirmMigrationText"
            values={{ files: checkedRun.sourceFiles.join(FILE_SEPARATOR) }}
          />
        </Text>
        <Text>
          {t('ConfirmMigrationTotals', { created, updated, skipped })}
        </Text>
        {errorMessages && (
          <ErrorNotification
            title={t('MigrationFailed')}
            messages={errorMessages}
          />
        )}
      </FlexBox>
    </Dialog>
  );
};
