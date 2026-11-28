import { useStatistics } from '../../../../api/statistics';
import type { DateRange } from '../../../../shared/components/DateRangeField/DateRangeField';
import { toStatisticsParams } from '../../utils/statisticsFilters';
import { WorkloadStatistics } from './WorkloadStatistics';

type WorkloadStatisticsContainerProps = {
  zahajeni: DateRange;
};

export const WorkloadStatisticsContainer: React.FC<
  WorkloadStatisticsContainerProps
> = ({ zahajeni }) => {
  const statistics = useStatistics(toStatisticsParams(zahajeni));

  return (
    <WorkloadStatistics
      statistics={statistics.data}
      hasLoadError={statistics.isError}
    />
  );
};
