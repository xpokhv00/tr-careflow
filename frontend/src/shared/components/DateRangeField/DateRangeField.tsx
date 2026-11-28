import { DatePicker, DatePickerInput } from '@carbon/react';
import { useMemo } from 'react';
import { useCommonTranslation } from '../../../i18n/hooks';
import { DATE_PICKER_FORMAT, parseIsoDate, toIsoDate } from '../../utils/date';

export type DateRange = {
  from: string | undefined;
  to: string | undefined;
};

type DateRangeFieldProps = {
  id: string;
  fromLabelText: string;
  toLabelText: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
};

export const DateRangeField: React.FC<DateRangeFieldProps> = ({
  id,
  fromLabelText,
  toLabelText,
  value: { from, to },
  onChange,
}) => {
  const { t, i18n } = useCommonTranslation();
  // DatePicker re-applies `value` whenever its identity changes, which would
  // discard a half-selected range on every render of the parent. The ends are
  // Date objects: DatePicker reads the strings of a range with `new Date()`,
  // which takes "03.11.2026" for the 11th of March.
  const pickerValue = useMemo(
    () => [parseIsoDate(from) ?? '', parseIsoDate(to) ?? ''],
    [from, to]
  );

  return (
    <DatePicker
      datePickerType="range"
      dateFormat={DATE_PICKER_FORMAT}
      locale={i18n.language}
      value={pickerValue}
      nextMonthAriaLabel={t('DatePickerNextMonth')}
      prevMonthAriaLabel={t('DatePickerPreviousMonth')}
      onChange={([fromDate, toDate]) =>
        onChange({
          from: fromDate && toIsoDate(fromDate),
          to: toDate && toIsoDate(toDate),
        })
      }
    >
      <DatePickerInput
        id={`${id}-from`}
        labelText={fromLabelText}
        placeholder={t('DatePlaceholder')}
      />
      <DatePickerInput
        id={`${id}-to`}
        labelText={toLabelText}
        placeholder={t('DatePlaceholder')}
      />
    </DatePicker>
  );
};
