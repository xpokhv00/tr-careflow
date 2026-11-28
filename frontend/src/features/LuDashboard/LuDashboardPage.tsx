import { useLuDashboardTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/components/PageLayout/PageLayout';
import { LuDashboardContainer } from './components/LuDashboard/LuDashboardContainer';

export const LuDashboardPage: React.FC = () => {
  const { t } = useLuDashboardTranslation();

  return (
    <PageLayout title={t('LuDashboardTitle')}>
      <LuDashboardContainer today={new Date()} />
    </PageLayout>
  );
};
