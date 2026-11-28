import { Tag } from '@carbon/react';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { formatDate, formatWeekday } from '../../../../shared/utils/date';
import styles from './MachineSchedule.module.scss';

type ScheduleDateHeaderProps = {
  date: string;
  isSelected: boolean;
};

export const ScheduleDateHeader: React.FC<ScheduleDateHeaderProps> = ({
  date,
  isSelected,
}) => {
  const { i18n } = useLuDashboardTranslation();
  const day = formatDate(date);

  return (
    <>
      <span className={styles.weekday}>
        {formatWeekday(date, i18n.language)}
      </span>{' '}
      {isSelected ? (
        <Tag type="blue" size="sm">
          {day}
        </Tag>
      ) : (
        day
      )}
    </>
  );
};
