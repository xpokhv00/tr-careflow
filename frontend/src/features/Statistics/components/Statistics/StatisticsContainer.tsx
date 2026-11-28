import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useState } from 'react';
import { SPACE } from '../../../../shared/utils/space';
import { DEFAULT_STATISTICS_FILTERS } from '../../utils/statisticsFilters';
import type { StatisticsFilterValues } from '../../utils/statisticsFilters';
import { PlanStatisticsContainer } from '../PlanStatistics/PlanStatisticsContainer';
import { WorkloadStatisticsContainer } from '../WorkloadStatistics/WorkloadStatisticsContainer';
import { StatisticsFilters } from './StatisticsFilters';

export const StatisticsContainer: React.FC = () => {
  const [filters, setFilters] = useState<StatisticsFilterValues>(
    DEFAULT_STATISTICS_FILTERS
  );

  return (
    <FlexBox direction="Column" gap={SPACE.small}>
      <StatisticsFilters values={filters} onChange={setFilters} />
      {filters.view === 'plany' ? (
        <PlanStatisticsContainer
          zahajeni={filters.zahajeni}
          typ={filters.typ}
        />
      ) : (
        <WorkloadStatisticsContainer zahajeni={filters.zahajeni} />
      )}
    </FlexBox>
  );
};
