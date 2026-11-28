import { ChevronLeft, ChevronRight } from '@carbon/icons-react';
import { IconButton } from '@carbon/react';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import {
  getNextDashboardDate,
  getPreviousDashboardDate,
  isDashboardDate,
} from '../../utils/dashboardDate';
import styles from './DateControls.module.scss';

const DATE_FIELD_ID = 'lu-dashboard-date';

type DateControlsProps = {
  date: string;
  onChange: (date: string) => void;
};

export const DateControls: React.FC<DateControlsProps> = ({
  date,
  onChange,
}) => {
  const { t } = useLuDashboardTranslation();
  const previousDate = getPreviousDashboardDate(date);
  const nextDate = getNextDashboardDate(date);

  return (
    <div
      role="group"
      aria-label={t('DateControls')}
      className={styles.controls}
    >
      <div className={styles.field}>
        <DateField
          id={DATE_FIELD_ID}
          labelText={t('DashboardDate')}
          value={date}
          onChange={(value) => {
            if (value && isDashboardDate(value)) {
              onChange(value);
            }
          }}
        />
      </div>
      <IconButton
        kind="ghost"
        size="md"
        label={t('PreviousDay')}
        disabled={!previousDate}
        onClick={() => previousDate && onChange(previousDate)}
      >
        <ChevronLeft />
      </IconButton>
      <IconButton
        kind="ghost"
        size="md"
        label={t('NextDay')}
        disabled={!nextDate}
        onClick={() => nextDate && onChange(nextDate)}
      >
        <ChevronRight />
      </IconButton>
    </div>
  );
};
