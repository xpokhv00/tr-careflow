import { ChevronLeft, ChevronRight } from '@carbon/icons-react';
import { IconButton } from '@carbon/react';
import { useState } from 'react';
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
  // The dashboard always shows a day: when the field is cleared or holds a day
  // the API rejects, a fresh field shows the selected day again.
  const [fieldRevision, setFieldRevision] = useState(0);
  const previousDate = getPreviousDashboardDate(date);
  const nextDate = getNextDashboardDate(date);

  return (
    <div
      role="group"
      aria-label={t('DateControls')}
      className={styles.controls}
    >
      <div>
        <DateField
          key={fieldRevision}
          id={DATE_FIELD_ID}
          labelText={t('DashboardDate')}
          value={date}
          onChange={(value) =>
            value && isDashboardDate(value)
              ? onChange(value)
              : setFieldRevision((revision) => revision + 1)
          }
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
