import type { LegacyIssueSeverity } from '../../../../api/legacyMigration';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import { localizeIssueSeverity } from '../../utils/localizeLegacyMigration';

type IssueSeverityStatusProps = {
  severity: LegacyIssueSeverity;
};

export const IssueSeverityStatus: React.FC<IssueSeverityStatusProps> = ({
  severity,
}) => (
  <StatusIndicator
    kind={severity === 'Error' ? 'failed' : 'caution-major'}
    label={localizeIssueSeverity(severity)}
  />
);
