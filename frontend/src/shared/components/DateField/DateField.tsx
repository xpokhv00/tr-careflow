import { DatePicker } from '@ui5/webcomponents-react/DatePicker';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { useCommonTranslation } from '../../../i18n/hooks';
import { DISPLAY_DATE_FORMAT, ISO_DATE_FORMAT } from '../../utils/date';

type DateFieldProps = {
  id: string;
  labelText: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  hideLabel?: boolean;
  disabled?: boolean;
};

export const DateField: React.FC<DateFieldProps> = ({
  id,
  labelText,
  value,
  onChange,
  hideLabel,
  disabled,
}) => {
  const { t } = useCommonTranslation();

  return (
    <FlexBox direction="Column">
      {!hideLabel && <Label for={id}>{labelText}</Label>}
      <DatePicker
        id={id}
        accessibleName={hideLabel ? labelText : undefined}
        value={value ?? ''}
        valueFormat={ISO_DATE_FORMAT}
        displayFormat={DISPLAY_DATE_FORMAT}
        placeholder={t('DatePlaceholder')}
        disabled={disabled}
        onChange={({ detail }) => {
          if (detail.valid) {
            onChange(detail.value === '' ? undefined : detail.value);
          }
        }}
      />
    </FlexBox>
  );
};
