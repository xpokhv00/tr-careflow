import type { LuDashboardDay } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import styles from './MachineSchedule.module.css';

type ScheduleDayProps = {
  day: LuDashboardDay | undefined;
};

export const ScheduleDay: React.FC<ScheduleDayProps> = ({ day }) => {
  const { t } = useLuDashboardTranslation();

  if (!day) {
    return t('NoValue');
  }
  const { patientCount, firstScheduledTime, lastScheduledTime } = day;

  return (
    <span className={styles.stack}>
      <strong>{patientCount}</strong>{' '}
      <span className={styles.note}>
        {firstScheduledTime && lastScheduledTime
          ? t('ScheduleTimes', {
              first: firstScheduledTime,
              last: lastScheduledTime,
            })
          : t('NoValue')}
      </span>
    </span>
  );
};
