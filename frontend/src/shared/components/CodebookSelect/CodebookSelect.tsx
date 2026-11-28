import { Select, SelectItem } from '@carbon/react';
import { parseOptionalNumber } from '../../utils/parseOptionalNumber';

export type CodebookOption = {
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
  size?: 'sm' | 'md';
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
  size,
}) => (
  <Select
    id={id}
    labelText={labelText}
    hideLabel={hideLabel}
    disabled={disabled}
    readOnly={readOnly}
    size={size}
    value={value ?? ''}
    onChange={(event) => onChange(parseOptionalNumber(event.target.value))}
  >
    <SelectItem value="" text={emptyText} />
    {options.map((option) => (
      <SelectItem key={option.value} value={option.value} text={option.label} />
    ))}
  </Select>
);
