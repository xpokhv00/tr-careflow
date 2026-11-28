import { Button, Heading, InlineLoading, Section, Stack } from '@carbon/react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { MigrationReport } from '../MigrationReport/MigrationReport';
import { MigrationFiles } from './MigrationFiles';
import styles from './MigrationUpload.module.scss';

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
    <Section as="section">
      <Stack gap={5}>
        <Heading className={styles.title}>{t('UploadTitle')}</Heading>
        <div className={styles.intro}>
          <p>{t('UploadIntro')}</p>
          <p>{t('UploadSteps')}</p>
        </div>
        <MigrationFiles
          files={files}
          isDisabled={isChecking}
          onAddFiles={onAddFiles}
          onRemoveFile={onRemoveFile}
        />
        <div className={styles.actions}>
          <Button
            kind={canMigrate ? 'tertiary' : 'primary'}
            disabled={files.length === 0 || isChecking}
            onClick={onCheck}
          >
            {t('CheckData')}
          </Button>
          <Button disabled={!canMigrate || isChecking} onClick={onMigrate}>
            {t('MigrateData')}
          </Button>
          {isChecking && (
            <InlineLoading
              description={t('Checking')}
              iconDescription={t('Checking')}
            />
          )}
        </div>
        {checkErrorMessages && (
          <ErrorNotification
            title={t('CheckFailed')}
            messages={checkErrorMessages}
          />
        )}
        {report && (
          <Section as="section">
            <Stack gap={5}>
              <div>
                <Heading className={styles.reportTitle}>
                  {report.dryRun ? t('DryRunReportTitle') : t('RunReportTitle')}
                </Heading>
                <p className={styles.note}>
                  {report.dryRun ? t('DryRunReportNote') : t('RunReportNote')}
                </p>
              </div>
              <MigrationReport key={String(report.dryRun)} run={report} />
            </Stack>
          </Section>
        )}
      </Stack>
    </Section>
  );
};
