import styles from './MachineSchedule.module.css';

type ScheduleDateHeaderProps = {
  weekday: string | undefined;
  day: string | undefined;
};

export const ScheduleDateHeader: React.FC<ScheduleDateHeaderProps> = ({
  weekday,
  day,
}) => (
  <span className={styles.stack}>
    <span className={styles.note}>{weekday}</span> <span>{day}</span>
  </span>
);
