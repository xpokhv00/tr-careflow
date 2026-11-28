import { DatePicker, DatePickerInput } from '@carbon/react';
import { useCommonTranslation } from '../../../i18n/hooks';
import { DATE_PICKER_FORMAT, formatDate, toIsoDate } from '../../utils/date';

type DateFieldProps = {
  id: string;
  labelText: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
};

export const DateField: React.FC<DateFieldProps> = ({
  id,
  labelText,
  value,
  onChange,
  disabled,
}) => {
  const { t, i18n } = useCommonTranslation();

  return (
    <DatePicker
      datePickerType="single"
      dateFormat={DATE_PICKER_FORMAT}
      locale={i18n.language}
      value={formatDate(value) ?? ''}
      nextMonthAriaLabel={t('DatePickerNextMonth')}
      prevMonthAriaLabel={t('DatePickerPreviousMonth')}
      onChange={([date]) => onChange(date ? toIsoDate(date) : undefined)}
    >
      <DatePickerInput
        id={id}
        labelText={labelText}
        placeholder={t('DatePlaceholder')}
        disabled={disabled}
      />
    </DatePicker>
  );
};
