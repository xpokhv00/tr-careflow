import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { parseOptionalNumber } from '../../utils/parseOptionalNumber';

const EMPTY_VALUE = '';

type CodebookOption = {
  value: number;
  label: string;
};

type CodebookSelectProps = {
  id: string;
  labelText: string;
  emptyText: string;
  options: Array<CodebookOption>;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  hideLabel?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
};

export const CodebookSelect: React.FC<CodebookSelectProps> = ({
  id,
  labelText,
  emptyText,
  options,
  value,
  onChange,
  hideLabel,
  disabled,
  readOnly,
}) => (
  <FlexBox direction="Column">
    {!hideLabel && <Label for={id}>{labelText}</Label>}
    <Select
      id={id}
      accessibleName={hideLabel ? labelText : undefined}
      value={value === undefined ? EMPTY_VALUE : String(value)}
      disabled={disabled}
      readonly={readOnly}
      onChange={({ detail }) =>
        onChange(
          parseOptionalNumber(detail.selectedOption.value ?? EMPTY_VALUE)
        )
      }
    >
      <Option value={EMPTY_VALUE}>{emptyText}</Option>
      {options.map((option) => (
        <Option key={option.value} value={String(option.value)}>
          {option.label}
        </Option>
      ))}
    </Select>
  </FlexBox>
);
