import type {
  PlanStatistics as PlanStatisticsData,
  PlanStatisticsTyp,
} from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { PlanStatisticsTable } from './PlanStatisticsTable';

type PlanStatisticsProps = {
  statistics: PlanStatisticsData | undefined;
  typ: PlanStatisticsTyp;
  hasLoadError: boolean;
};

export const PlanStatistics: React.FC<PlanStatisticsProps> = ({
  statistics,
  typ,
  hasLoadError,
}) => {
  const { t } = useStatisticsTranslation();

  if (hasLoadError) {
    return <ErrorNotification title={t('StatisticsLoadingFailed')} />;
  }
  if (!statistics) {
    return <LoadingIndicator />;
  }
  return (
    <PlanStatisticsTable
      title={typ === 'Fyzici' ? t('PlanTitleFyzici') : t('PlanTitleLekari')}
      statistics={statistics}
    />
  );
};
