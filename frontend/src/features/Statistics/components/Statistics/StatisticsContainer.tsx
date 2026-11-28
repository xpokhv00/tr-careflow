import { Stack } from '@carbon/react';
import { useState } from 'react';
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
    <Stack gap={6}>
      <StatisticsFilters values={filters} onChange={setFilters} />
      {filters.view === 'plany' ? (
        <PlanStatisticsContainer
          zahajeni={filters.zahajeni}
          typ={filters.typ}
        />
      ) : (
        <WorkloadStatisticsContainer zahajeni={filters.zahajeni} />
      )}
    </Stack>
  );
};
