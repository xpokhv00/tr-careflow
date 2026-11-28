import { Bar } from '@ui5/webcomponents-react/Bar';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { DefinitionList } from '../../../../shared/components/DefinitionList/DefinitionList';
import { formatServerDateTime } from '../../../../shared/utils/date';
import { SPACE } from '../../../../shared/utils/space';
import {
  localizeMigrationSource,
  localizeSourceFormat,
} from '../../utils/localizeLegacyMigration';
import { MigrationReport } from '../MigrationReport/MigrationReport';
import styles from './MigrationRunModal.module.css';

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

  return (
    <Dialog
      open
      headerText={t('RunDetailTitle', { date: startedAt })}
      footer={
        <Bar
          design="Footer"
          endContent={
            <Button design="Emphasized" onClick={onClose}>
              {t('Close')}
            </Button>
          }
        />
      }
      onClose={onClose}
    >
      <FlexBox className={styles.content} direction="Column" gap={SPACE.small}>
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
      </FlexBox>
    </Dialog>
  );
};
