import type { LegacyMigrationStatus } from '../../../../api/legacyMigration';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import type { StatusKind } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import { localizeMigrationStatus } from '../../utils/localizeLegacyMigration';

type MigrationStatusProps = {
  status: LegacyMigrationStatus;
};

export const MigrationStatus: React.FC<MigrationStatusProps> = ({ status }) => (
  <StatusIndicator
    kind={getStatusKind(status)}
    label={localizeMigrationStatus(status)}
  />
);

function getStatusKind(status: LegacyMigrationStatus): StatusKind {
  switch (status) {
    case 'Completed':
      return 'succeeded';
    case 'CompletedWithIssues':
      return 'caution-major';
    case 'Failed':
      return 'failed';
  }
}
