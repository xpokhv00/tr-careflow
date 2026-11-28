import { BarChart } from '@ui5/webcomponents-react-charts/BarChart';
import type { BarChartProps } from '@ui5/webcomponents-react-charts/BarChart';
import { useMemo } from 'react';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import type { StatRow } from '../../utils/statItems';
import styles from './StatBlock.module.css';

const DIMENSIONS: BarChartProps['dimensions'] = [{ accessor: 'key' }];

type StatChartProps = {
  title: string;
  rows: Array<StatRow>;
};

export const StatChart: React.FC<StatChartProps> = ({ title, rows }) => {
  const { t } = useStatisticsTranslation();
  const countLabel = t('StatColumnCount');
  // The chart prepares its bars again whenever `measures` is a new array.
  const measures = useMemo<BarChartProps['measures']>(
    () => [{ accessor: 'count', label: countLabel }],
    [countLabel]
  );

  return (
    <div className={styles.chart} role="img" aria-label={title}>
      <BarChart
        className={styles.plot}
        dataset={rows}
        dimensions={DIMENSIONS}
        measures={measures}
      />
    </div>
  );
};
