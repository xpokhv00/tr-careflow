import { Text } from '@ui5/webcomponents-react/Text';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { formatDate } from '../../../../shared/utils/date';
import { hasSelectedDayPatients } from '../../utils/machineLoad';
import { DashboardPanel } from '../DashboardPanel/DashboardPanel';
import { ProgressChart } from './ProgressChart';
import { ProgressSummary } from './ProgressSummary';

type TreatmentProgressProps = {
  date: string;
  machines: Array<
    Pick<
      LuDashboardMachine,
      'machineId' | 'completedPatients' | 'remainingPatients'
    >
  >;
};

export const TreatmentProgress: React.FC<TreatmentProgressProps> = ({
  date,
  machines,
}) => {
  const { t } = useLuDashboardTranslation();

  return (
    <DashboardPanel
      title={t('ProgressTitle')}
      description={t('ProgressDescription', { date: formatDate(date) })}
    >
      {hasSelectedDayPatients(machines) ? (
        <>
          <ProgressChart machines={machines} />
          <ProgressSummary machines={machines} />
        </>
      ) : (
        <Text>{t('ProgressNoTreatments')}</Text>
      )}
    </DashboardPanel>
  );
};
