import { usePlanStatistics } from '../../../../api/statistics';
import type { PlanStatisticsTyp } from '../../../../api/statistics';
import type { DateRange } from '../../../../shared/components/DateRangeField/DateRangeField';
import { toPlanStatisticsParams } from '../../utils/statisticsFilters';
import { PlanStatistics } from './PlanStatistics';

type PlanStatisticsContainerProps = {
  zahajeni: DateRange;
  typ: PlanStatisticsTyp;
};

export const PlanStatisticsContainer: React.FC<
  PlanStatisticsContainerProps
> = ({ zahajeni, typ }) => {
  const planStatistics = usePlanStatistics(
    toPlanStatisticsParams(zahajeni, typ)
  );

  return (
    <PlanStatistics
      statistics={planStatistics.data}
      typ={typ}
      hasLoadError={planStatistics.isError}
    />
  );
};
