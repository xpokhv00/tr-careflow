import { useStatisticsTranslation } from '../../i18n/hooks';
import { PageLayout } from '../../shared/carbon/PageLayout/PageLayout';
import { StatisticsContainer } from './components/Statistics/StatisticsContainer';

export const StatisticsPage: React.FC = () => {
  const { t } = useStatisticsTranslation();

  return (
    <PageLayout title={t('StatisticsTitle')}>
      <StatisticsContainer />
    </PageLayout>
  );
};
