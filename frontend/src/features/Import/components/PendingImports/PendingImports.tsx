import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { ImportZaznam } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { SPACE } from '../../../../shared/utils/space';
import type { ImportActionKind } from '../../hooks/useImportAction';
import { PendingImportsTable } from './PendingImportsTable';

type PendingImportsProps = {
  result: PagedResult<ImportZaznam> | undefined;
  hasLoadError: boolean;
  pendingAction: ImportActionKind | undefined;
  actionErrorMessages: Array<string> | undefined;
  onConfirm: (zaznamy: Array<ImportZaznam>) => void;
  onReject: (zaznamy: Array<ImportZaznam>) => void;
  onRefresh: () => void;
};

export const PendingImports: React.FC<PendingImportsProps> = ({
  result,
  hasLoadError,
  pendingAction,
  actionErrorMessages,
  onConfirm,
  onReject,
  onRefresh,
}) => {
  const { t } = useImportTranslation();

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {actionErrorMessages && (
        <ErrorNotification
          title={t('ActionFailed')}
          messages={actionErrorMessages}
        />
      )}
      {!result && !hasLoadError && <LoadingIndicator />}
      {result && (
        <PendingImportsTable
          zaznamy={result.items}
          pendingAction={pendingAction}
          onConfirm={onConfirm}
          onReject={onReject}
          onRefresh={onRefresh}
        />
      )}
    </FlexBox>
  );
};
