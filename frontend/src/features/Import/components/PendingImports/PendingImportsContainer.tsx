import { useNavigate } from 'react-router';
import { useImportList, useRefreshImports } from '../../../../api/import';
import { getSerieDetailPath } from '../../../../routes';
import { useImportAction } from '../../hooks/useImportAction';
import { ImportResultModal } from '../ImportResultModal/ImportResultModal';
import { PendingImports } from './PendingImports';

export const PendingImportsContainer: React.FC = () => {
  const navigate = useNavigate();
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
          onOpenSerie={(serieId) => {
            action.closeResult();
            void navigate(getSerieDetailPath(serieId));
          }}
          onClose={action.closeResult}
        />
      )}
    </>
  );
};
