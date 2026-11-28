import { useImportTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/components/PageLayout/PageLayout';
import { ImportTabsContainer } from './components/ImportTabs/ImportTabsContainer';

export const ImportPage: React.FC = () => {
  const { t } = useImportTranslation();

  return (
    <PageLayout title={t('ImportTitle')}>
      <p>{t('ImportSubtitle')}</p>
      <ImportTabsContainer />
    </PageLayout>
  );
};
