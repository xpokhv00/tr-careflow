import { useLegacyMigrationTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/carbon/PageLayout/PageLayout';
import { MigrationHistoryContainer } from './components/MigrationHistory/MigrationHistoryContainer';
import { MigrationUploadContainer } from './components/MigrationUpload/MigrationUploadContainer';

export const LegacyMigrationPage: React.FC = () => {
  const { t } = useLegacyMigrationTranslation();

  return (
    <PageLayout title={t('LegacyMigrationTitle')}>
      <MigrationUploadContainer />
      <MigrationHistoryContainer />
    </PageLayout>
  );
};
