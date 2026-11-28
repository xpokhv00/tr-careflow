import { useImportList } from '../../../../api/import';
import { ImportBatchesContainer } from '../ImportBatches/ImportBatchesContainer';
import { ImportHistoryContainer } from '../ImportHistory/ImportHistoryContainer';
import { PendingImportsContainer } from '../PendingImports/PendingImportsContainer';
import { ImportTabs } from './ImportTabs';

export const ImportTabsContainer: React.FC = () => {
  const pending = useImportList('Prijato');

  return (
    <ImportTabs
      pendingCount={pending.data?.totalCount ?? 0}
      pending={<PendingImportsContainer />}
      history={<ImportHistoryContainer />}
      batches={<ImportBatchesContainer />}
    />
  );
};
