import { Modal, Stack } from '@carbon/react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { DefinitionList } from '../../../../shared/components/DefinitionList/DefinitionList';
import { formatServerDateTime } from '../../../../shared/utils/date';
import {
  localizeMigrationSource,
  localizeSourceFormat,
} from '../../utils/localizeLegacyMigration';
import { MigrationReport } from '../MigrationReport/MigrationReport';

const FILE_SEPARATOR = ', ';

type MigrationRunModalProps = {
  run: LegacyMigrationRun;
  onClose: () => void;
};

export const MigrationRunModal: React.FC<MigrationRunModalProps> = ({
  run,
  onClose,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const noValue = t('NoValue');
  const startedAt = formatServerDateTime(run.startedAt) ?? noValue;
  const heading = t('RunDetailTitle', { date: startedAt });

  return (
    <Modal
      open
      passiveModal
      size="lg"
      hasScrollingContent
      aria-label={heading}
      modalHeading={heading}
      closeButtonLabel={t('Close')}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <DefinitionList
          ariaLabel={t('RunSummary')}
          definitions={[
            { label: t('ColumnStartedAt'), value: startedAt },
            {
              label: t('ColumnFinishedAt'),
              value: formatServerDateTime(run.finishedAt) ?? noValue,
            },
            { label: t('ColumnStartedBy'), value: run.startedBy },
            {
              label: t('ColumnSource'),
              value: localizeMigrationSource(run.source),
            },
            {
              label: t('ColumnFormat'),
              value: localizeSourceFormat(run.sourceFormat),
            },
            {
              label: t('ColumnFiles'),
              value: run.sourceFiles.join(FILE_SEPARATOR),
            },
          ]}
        />
        <MigrationReport run={run} />
      </Stack>
    </Modal>
  );
};
