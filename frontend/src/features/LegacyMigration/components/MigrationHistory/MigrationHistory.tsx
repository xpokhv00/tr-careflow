import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { MigrationHistoryTable } from './MigrationHistoryTable';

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
    return <LoadingIndicator />;
  }
  return <MigrationHistoryTable runs={runs} onOpen={onOpen} />;
};
