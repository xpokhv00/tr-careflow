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
}) => {
  const selectValue = value === undefined ? EMPTY_VALUE : String(value);

  return (
    <FlexBox direction="Column">
      {!hideLabel && <Label for={id}>{labelText}</Label>}
      <Select
        id={id}
        accessibleName={hideLabel ? labelText : undefined}
        value={selectValue}
        disabled={disabled}
        readonly={readOnly}
        onChange={({ target, detail }) => {
          const pickedValue = detail.selectedOption.value ?? EMPTY_VALUE;
          // The select has already switched to the picked option. It goes
          // back to the value of the parent, so a change the parent does not
          // accept (a save that fails) is not left on the screen.
          target.value = selectValue;
          onChange(parseOptionalNumber(pickedValue));
        }}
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
};
