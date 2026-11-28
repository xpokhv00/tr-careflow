import { BarChart } from '@ui5/webcomponents-react-charts/BarChart';
import type { BarChartProps } from '@ui5/webcomponents-react-charts/BarChart';
import { useMemo } from 'react';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import styles from './TreatmentProgress.module.css';

const DIMENSIONS: BarChartProps['dimensions'] = [{ accessor: 'machineId' }];
const STACK_ID = 'progress';
const COMPLETED_COLOR = 'var(--sapChart_OrderedColor_1)';
const REMAINING_COLOR = 'var(--sapChart_OrderedColor_3)';

type ProgressChartProps = {
  machines: Array<
    Pick<
      LuDashboardMachine,
      'machineId' | 'completedPatients' | 'remainingPatients'
    >
  >;
};

export const ProgressChart: React.FC<ProgressChartProps> = ({ machines }) => {
  const { t } = useLuDashboardTranslation();
  const completedLabel = t('ProgressCompleted');
  const remainingLabel = t('ProgressRemaining');
  // The chart prepares its bars again whenever `measures` is a new array.
  const measures = useMemo<BarChartProps['measures']>(
    () => [
      {
        accessor: 'completedPatients',
        label: completedLabel,
        stackId: STACK_ID,
        color: COMPLETED_COLOR,
      },
      {
        accessor: 'remainingPatients',
        label: remainingLabel,
        stackId: STACK_ID,
        color: REMAINING_COLOR,
      },
    ],
    [completedLabel, remainingLabel]
  );

  return (
    <BarChart
      className={styles.chart}
      role="img"
      aria-label={t('ProgressTitle')}
      dataset={machines}
      dimensions={DIMENSIONS}
      measures={measures}
    />
  );
};
