import { useImportDavky, useNacistDavkuZnovu } from '../../../../api/import';
import { ImportBatches } from './ImportBatches';

export const ImportBatchesContainer: React.FC = () => {
  const davky = useImportDavky();
  const reload = useNacistDavkuZnovu();

  return (
    <ImportBatches
      result={davky.data}
      hasLoadError={davky.isError}
      isReloading={reload.isPending}
      isReloadScheduled={reload.isSuccess}
      hasReloadError={reload.isError}
      onReload={({ importDavkaID }) => reload.mutate(importDavkaID)}
    />
  );
};
