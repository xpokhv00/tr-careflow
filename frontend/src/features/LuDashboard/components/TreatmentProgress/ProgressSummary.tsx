import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { getSelectedDayPatients } from '../../utils/machineLoad';
import styles from './TreatmentProgress.module.css';

type ProgressSummaryProps = {
  machines: Array<
    Pick<
      LuDashboardMachine,
      'machineId' | 'completedPatients' | 'remainingPatients'
    >
  >;
};

export const ProgressSummary: React.FC<ProgressSummaryProps> = ({
  machines,
}) => {
  const { t } = useLuDashboardTranslation();

  return (
    <dl className={styles.summary}>
      {machines.map((machine) => {
        const total = getSelectedDayPatients(machine);

        return (
          <div key={machine.machineId}>
            <dt>{machine.machineId}</dt>
            <dd>
              {total === 0
                ? t('ProgressMachineIdle')
                : t('ProgressMachine', {
                    completed: machine.completedPatients,
                    total,
                    remaining: machine.remainingPatients,
                  })}
            </dd>
          </div>
        );
      })}
    </dl>
  );
};
