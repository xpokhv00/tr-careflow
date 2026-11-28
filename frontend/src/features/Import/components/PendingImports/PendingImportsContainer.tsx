import { useImportList, useRefreshImports } from '../../../../api/import';
import { useImportAction } from '../../hooks/useImportAction';
import { ImportResultModal } from '../ImportResultModal/ImportResultModal';
import { PendingImports } from './PendingImports';

export const PendingImportsContainer: React.FC = () => {
  const pending = useImportList('Prijato');
  const refreshImports = useRefreshImports();
  const action = useImportAction();

  return (
    <>
      <PendingImports
        result={pending.data}
        hasLoadError={pending.isError}
        pendingAction={action.pendingKind}
        actionErrorMessages={action.errorMessages}
        onConfirm={(zaznamy) => action.run('zpracovat', zaznamy)}
        onReject={(zaznamy) => action.run('zamitnout', zaznamy)}
        onRefresh={() => void refreshImports()}
      />
      {action.result && (
        <ImportResultModal
          result={action.result}
          onClose={action.closeResult}
        />
      )}
    </>
  );
};
