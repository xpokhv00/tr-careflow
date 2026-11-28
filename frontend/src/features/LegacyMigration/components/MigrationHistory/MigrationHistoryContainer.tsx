import { useState } from 'react';
import { useLegacyMigrationRuns } from '../../../../api/legacyMigration';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { MigrationHistory } from './MigrationHistory';
import { MigrationRunModal } from './MigrationRunModal';

export const MigrationHistoryContainer: React.FC = () => {
  const [openRun, setOpenRun] = useState<LegacyMigrationRun>();
  const runs = useLegacyMigrationRuns();

  return (
    <>
      <MigrationHistory
        runs={runs.data}
        hasLoadError={runs.isError}
        onOpen={setOpenRun}
      />
      {openRun && (
        <MigrationRunModal
          run={openRun}
          onClose={() => setOpenRun(undefined)}
        />
      )}
    </>
  );
};
