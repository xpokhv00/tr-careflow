import { DataTableSkeleton } from '@carbon/react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { MigrationHistoryTable } from './MigrationHistoryTable';

const SKELETON_COLUMN_COUNT = 8;

type MigrationHistoryProps = {
  runs: Array<LegacyMigrationRun> | undefined;
  hasLoadError: boolean;
  onOpen: (run: LegacyMigrationRun) => void;
};

export const MigrationHistory: React.FC<MigrationHistoryProps> = ({
  runs,
  hasLoadError,
  onOpen,
}) => {
  const { t } = useLegacyMigrationTranslation();

  if (hasLoadError && !runs) {
    return <ErrorNotification title={t('LoadingFailed')} />;
  }
  if (!runs) {
    return (
      <DataTableSkeleton
        aria-label={t('Loading')}
        columnCount={SKELETON_COLUMN_COUNT}
        showToolbar={false}
      />
    );
  }
  return <MigrationHistoryTable runs={runs} onOpen={onOpen} />;
};
