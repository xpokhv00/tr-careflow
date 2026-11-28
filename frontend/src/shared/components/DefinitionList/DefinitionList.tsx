import {
  StructuredListBody,
  StructuredListCell,
  StructuredListRow,
  StructuredListWrapper,
} from '@carbon/react';
import styles from './DefinitionList.module.scss';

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
  <StructuredListWrapper isCondensed aria-label={ariaLabel}>
    <StructuredListBody>
      {definitions.map(({ label, value }) => (
        <StructuredListRow key={label}>
          <StructuredListCell className={styles.label}>
            {label}
          </StructuredListCell>
          <StructuredListCell>{value}</StructuredListCell>
        </StructuredListRow>
      ))}
    </StructuredListBody>
  </StructuredListWrapper>
);
