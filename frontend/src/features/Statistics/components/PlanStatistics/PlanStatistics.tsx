import { DataTableSkeleton } from '@carbon/react';
import type {
  PlanStatistics as PlanStatisticsData,
  PlanStatisticsTyp,
} from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { PlanStatisticsTable } from './PlanStatisticsTable';

const SKELETON_COLUMN_COUNT = 6;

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
    return (
      <DataTableSkeleton
        aria-label={t('Loading')}
        columnCount={SKELETON_COLUMN_COUNT}
        showToolbar={false}
      />
    );
  }
  return (
    <PlanStatisticsTable
      title={typ === 'Fyzici' ? t('PlanTitleFyzici') : t('PlanTitleLekari')}
      statistics={statistics}
    />
  );
};
