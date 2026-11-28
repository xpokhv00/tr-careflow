import { Form } from '@ui5/webcomponents-react/Form';
import { FormItem } from '@ui5/webcomponents-react/FormItem';
import { Label } from '@ui5/webcomponents-react/Label';
import { Text } from '@ui5/webcomponents-react/Text';

const COLUMNS_BY_SCREEN_SIZE = 'S1 M2 L2 XL3';

type Definition = {
  label: string;
  value: React.ReactNode;
};

type DefinitionListProps = {
  ariaLabel: string;
  definitions: Array<Definition>;
};

export const DefinitionList: React.FC<DefinitionListProps> = ({
  ariaLabel,
  definitions,
}) => (
  <Form accessibleName={ariaLabel} layout={COLUMNS_BY_SCREEN_SIZE}>
    {definitions.map(({ label, value }) => (
      <FormItem key={label} labelContent={<Label showColon>{label}</Label>}>
        {typeof value === 'string' ? <Text>{value}</Text> : value}
      </FormItem>
    ))}
  </Form>
);
