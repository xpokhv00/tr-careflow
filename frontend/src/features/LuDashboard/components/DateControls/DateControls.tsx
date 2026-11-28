import slimArrowLeftIcon from '@ui5/webcomponents-icons/dist/slim-arrow-left.js';
import slimArrowRightIcon from '@ui5/webcomponents-icons/dist/slim-arrow-right.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { SPACE } from '../../../../shared/utils/space';
import {
  getNextDashboardDate,
  getPreviousDashboardDate,
  isDashboardDate,
} from '../../utils/dashboardDate';

const DATE_FIELD_ID = 'lu-dashboard-date';

type DateControlsProps = {
  date: string;
  onChange: (date: string) => void;
  slot?: string;
};

export const DateControls: React.FC<DateControlsProps> = ({
  date,
  onChange,
  slot,
}) => {
  const { t } = useLuDashboardTranslation();
  const previousDate = getPreviousDashboardDate(date);
  const nextDate = getNextDashboardDate(date);

  return (
    <FlexBox
      slot={slot}
      alignItems="Center"
      justifyContent="End"
      gap={SPACE.tiny}
      role="group"
      aria-label={t('DateControls')}
    >
      <Button
        icon={slimArrowLeftIcon}
        tooltip={t('PreviousDay')}
        accessibleName={t('PreviousDay')}
        disabled={!previousDate}
        onClick={() => previousDate && onChange(previousDate)}
      />
      <DateField
        id={DATE_FIELD_ID}
        labelText={t('DashboardDate')}
        hideLabel
        value={date}
        onChange={(value) => {
          if (value && isDashboardDate(value)) {
            onChange(value);
          }
        }}
      />
      <Button
        icon={slimArrowRightIcon}
        tooltip={t('NextDay')}
        accessibleName={t('NextDay')}
        disabled={!nextDate}
        onClick={() => nextDate && onChange(nextDate)}
      />
    </FlexBox>
  );
};
