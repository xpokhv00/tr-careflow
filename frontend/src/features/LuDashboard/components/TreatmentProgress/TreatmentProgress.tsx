import { Stack } from '@carbon/react';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { formatDate } from '../../../../shared/utils/date';
import { hasSelectedDayPatients } from '../../utils/machineLoad';
import { DashboardPanel } from '../DashboardPanel/DashboardPanel';
import { MachineProgress } from './MachineProgress';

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
        <Stack gap={5}>
          {machines.map((machine) => (
            <MachineProgress key={machine.machineId} machine={machine} />
          ))}
        </Stack>
      ) : (
        <p>{t('ProgressNoTreatments')}</p>
      )}
    </DashboardPanel>
  );
};
