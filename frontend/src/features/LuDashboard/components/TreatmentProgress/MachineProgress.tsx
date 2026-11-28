import { ProgressBar } from '@carbon/react';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { getSelectedDayPatients } from '../../utils/machineLoad';
import styles from './TreatmentProgress.module.scss';

const IDLE_PROGRESS_MAX = 1;

type MachineProgressProps = {
  machine: Pick<
    LuDashboardMachine,
    'machineId' | 'completedPatients' | 'remainingPatients'
  >;
};

export const MachineProgress: React.FC<MachineProgressProps> = ({
  machine,
}) => {
  const { t } = useLuDashboardTranslation();
  const { machineId, completedPatients, remainingPatients } = machine;
  const total = getSelectedDayPatients(machine);

  if (total === 0) {
    return (
      <div>
        <ProgressBar label={machineId} value={0} max={IDLE_PROGRESS_MAX} />
        <p className={styles.counts}>{t('ProgressMachineIdle')}</p>
      </div>
    );
  }
  return (
    <div>
      <ProgressBar
        label={machineId}
        value={completedPatients}
        max={total}
        status={remainingPatients === 0 ? 'finished' : 'active'}
      />
      <p className={styles.counts}>
        {t('ProgressMachine', {
          completed: completedPatients,
          total,
          remaining: remainingPatients,
        })}
      </p>
    </div>
  );
};
