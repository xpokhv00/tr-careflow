import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { MigrationReport } from '../MigrationReport/MigrationReport';
import { MigrationFiles } from './MigrationFiles';
import styles from './MigrationUpload.module.css';

type MigrationUploadProps = {
  files: Array<File>;
  report: LegacyMigrationRun | undefined;
  isChecking: boolean;
  canMigrate: boolean;
  checkErrorMessages: Array<string> | undefined;
  onAddFiles: (files: Array<File>) => void;
  onRemoveFile: (file: File) => void;
  onCheck: () => void;
  onMigrate: () => void;
};

export const MigrationUpload: React.FC<MigrationUploadProps> = ({
  files,
  report,
  isChecking,
  canMigrate,
  checkErrorMessages,
  onAddFiles,
  onRemoveFile,
  onCheck,
  onMigrate,
}) => {
  const { t } = useLegacyMigrationTranslation();

  return (
    <FlexBox direction="Column" gap={SPACE.small}>
      <FlexBox className={styles.intro} direction="Column" gap={SPACE.tiny}>
        <Title level="H2" size="H5">
          {t('UploadTitle')}
        </Title>
        <Text>{t('UploadIntro')}</Text>
        <Text>{t('UploadSteps')}</Text>
      </FlexBox>
      <MigrationFiles
        files={files}
        isDisabled={isChecking}
        onAddFiles={onAddFiles}
        onRemoveFile={onRemoveFile}
      />
      <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.tiny}>
        <Button
          design={canMigrate ? 'Default' : 'Emphasized'}
          disabled={files.length === 0 || isChecking}
          onClick={onCheck}
        >
          {isChecking ? t('Checking') : t('CheckData')}
        </Button>
        <Button
          design={canMigrate ? 'Emphasized' : 'Default'}
          disabled={!canMigrate || isChecking}
          onClick={onMigrate}
        >
          {t('MigrateData')}
        </Button>
      </FlexBox>
      {checkErrorMessages && (
        <ErrorNotification
          title={t('CheckFailed')}
          messages={checkErrorMessages}
        />
      )}
      {report && (
        <FlexBox direction="Column" gap={SPACE.tiny}>
          <Title level="H3" size="H5">
            {report.dryRun ? t('DryRunReportTitle') : t('RunReportTitle')}
          </Title>
          <Text>
            {report.dryRun ? t('DryRunReportNote') : t('RunReportNote')}
          </Text>
          <MigrationReport key={String(report.dryRun)} run={report} />
        </FlexBox>
      )}
    </FlexBox>
  );
};
