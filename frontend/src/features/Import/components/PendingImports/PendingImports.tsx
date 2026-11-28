import { DataTableSkeleton, Stack } from '@carbon/react';
import type { ImportZaznam } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import type { ImportActionKind } from '../../hooks/useImportAction';
import { PendingImportsTable } from './PendingImportsTable';

const SKELETON_COLUMN_COUNT = 8;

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
    <Stack gap={5}>
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {actionErrorMessages && (
        <ErrorNotification
          title={t('ActionFailed')}
          messages={actionErrorMessages}
        />
      )}
      {!result && !hasLoadError && (
        <DataTableSkeleton
          aria-label={t('Loading')}
          columnCount={SKELETON_COLUMN_COUNT}
          showHeader={false}
          showToolbar={false}
        />
      )}
      {result && (
        <PendingImportsTable
          zaznamy={result.items}
          totalCount={result.totalCount}
          pendingAction={pendingAction}
          onConfirm={onConfirm}
          onReject={onReject}
          onRefresh={onRefresh}
        />
      )}
    </Stack>
  );
};
