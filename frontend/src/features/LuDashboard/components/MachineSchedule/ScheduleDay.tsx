import { Tag } from '@carbon/react';
import type { LuDashboardDay } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import styles from './MachineSchedule.module.scss';

type ScheduleDayProps = {
  day: LuDashboardDay;
  isSelected: boolean;
};

export const ScheduleDay: React.FC<ScheduleDayProps> = ({
  day: { patientCount, firstScheduledTime, lastScheduledTime },
  isSelected,
}) => {
  const { t } = useLuDashboardTranslation();

  return (
    <div className={styles.day}>
      {isSelected ? (
        <Tag type="blue" size="sm">
          {patientCount}
        </Tag>
      ) : (
        <strong>{patientCount}</strong>
      )}{' '}
      <span className={styles.times}>
        {firstScheduledTime && lastScheduledTime
          ? t('ScheduleTimes', {
              first: firstScheduledTime,
              last: lastScheduledTime,
            })
          : t('NoValue')}
      </span>
    </div>
  );
};
