import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useLegacyMigrationTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/components/PageLayout/PageLayout';
import { SPACE } from '../../shared/utils/space';
import { MigrationHistoryContainer } from './components/MigrationHistory/MigrationHistoryContainer';
import { MigrationUploadContainer } from './components/MigrationUpload/MigrationUploadContainer';

export const LegacyMigrationPage: React.FC = () => {
  const { t } = useLegacyMigrationTranslation();

  return (
    <PageLayout title={t('LegacyMigrationTitle')} isPadded>
      <FlexBox direction="Column" gap={SPACE.small}>
        <MigrationUploadContainer />
        <MigrationHistoryContainer />
      </FlexBox>
    </PageLayout>
  );
};
