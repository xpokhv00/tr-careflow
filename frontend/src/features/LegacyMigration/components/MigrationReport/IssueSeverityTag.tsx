import { Tag } from '@carbon/react';
import type { LegacyIssueSeverity } from '../../../../api/legacyMigration';
import { localizeIssueSeverity } from '../../utils/localizeLegacyMigration';

type IssueSeverityTagProps = {
  severity: LegacyIssueSeverity;
};

export const IssueSeverityTag: React.FC<IssueSeverityTagProps> = ({
  severity,
}) => (
  <Tag type={severity === 'Error' ? 'red' : 'purple'}>
    {localizeIssueSeverity(severity)}
  </Tag>
);
