import { useCodebooksTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/components/PageLayout/PageLayout';
import { CodebookTabs } from './components/CodebookTabs/CodebookTabs';

export const CodebooksPage: React.FC = () => {
  const { t } = useCodebooksTranslation();

  return (
    <PageLayout title={t('CodebooksTitle')}>
      <CodebookTabs />
    </PageLayout>
  );
};
