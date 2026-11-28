import { Tag } from '@carbon/react';
import type { LegacyMigrationStatus } from '../../../../api/legacyMigration';
import { localizeMigrationStatus } from '../../utils/localizeLegacyMigration';

type MigrationStatusTagProps = {
  status: LegacyMigrationStatus;
};

export const MigrationStatusTag: React.FC<MigrationStatusTagProps> = ({
  status,
}) => (
  <Tag type={getStatusTagType(status)}>{localizeMigrationStatus(status)}</Tag>
);

function getStatusTagType(
  status: LegacyMigrationStatus
): 'green' | 'purple' | 'red' {
  switch (status) {
    case 'Completed':
      return 'green';
    case 'CompletedWithIssues':
      return 'purple';
    case 'Failed':
      return 'red';
  }
}
