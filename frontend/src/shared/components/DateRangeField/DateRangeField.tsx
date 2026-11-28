import { DateRangePicker } from '@ui5/webcomponents-react/DateRangePicker';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { useCommonTranslation } from '../../../i18n/hooks';
import {
  DISPLAY_DATE_FORMAT,
  ISO_DATE_FORMAT,
  parseIsoDate,
} from '../../utils/date';

const RANGE_DELIMITER = '–';
const RANGE_END_COUNT = 2;

export type DateRange = {
  from: string | undefined;
  to: string | undefined;
};

type DateRangeFieldProps = {
  id: string;
  labelText: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
};

export const DateRangeField: React.FC<DateRangeFieldProps> = ({
  id,
  labelText,
  value,
  onChange,
}) => {
  const { t } = useCommonTranslation();

  return (
    <FlexBox direction="Column">
      <Label for={id}>{labelText}</Label>
      <DateRangePicker
        id={id}
        value={toPickerValue(value)}
        valueFormat={ISO_DATE_FORMAT}
        displayFormat={DISPLAY_DATE_FORMAT}
        delimiter={RANGE_DELIMITER}
        placeholder={t('DateRangePlaceholder')}
        onChange={({ detail }) => {
          const range = toDateRange(detail.value);
          if (range) {
            onChange(range);
          }
        }}
      />
    </FlexBox>
  );
};

function toPickerValue({ from, to }: DateRange): string {
  return [from, to]
    .filter((date) => date !== undefined)
    .join(` ${RANGE_DELIMITER} `);
}

// The `valid` flag of the change event cannot be used: for typed text the
// picker checks it against the value format instead of the display format.
// The value itself arrives converted to ISO dates whenever it was understood.
function toDateRange(pickerValue: string): DateRange | undefined {
  const dates = pickerValue
    .split(RANGE_DELIMITER)
    .map((date) => date.trim())
    .filter((date) => date !== '');
  if (dates.length > RANGE_END_COUNT || !dates.every(parseIsoDate)) {
    return undefined;
  }
  const [from, to] = dates;
  return { from, to };
}
