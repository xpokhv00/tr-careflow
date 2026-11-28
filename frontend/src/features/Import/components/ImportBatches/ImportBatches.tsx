import {
  Callout,
  DataTableSkeleton,
  InlineNotification,
  Stack,
} from '@carbon/react';
import type { ImportDavka } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { ImportBatchesTable } from './ImportBatchesTable';

const SKELETON_COLUMN_COUNT = 8;

type ImportBatchesProps = {
  result: PagedResult<ImportDavka> | undefined;
  hasLoadError: boolean;
  isReloading: boolean;
  isReloadScheduled: boolean;
  hasReloadError: boolean;
  onReload: (davka: ImportDavka) => void;
};

export const ImportBatches: React.FC<ImportBatchesProps> = ({
  result,
  hasLoadError,
  isReloading,
  isReloadScheduled,
  hasReloadError,
  onReload,
}) => {
  const { t } = useImportTranslation();

  return (
    <Stack gap={5}>
      <Callout
        kind="info"
        lowContrast
        title={t('BatchesInfoTitle')}
        subtitle={t('BatchesInfo')}
        statusIconDescription={t('InformationIconDescription')}
      />
      {isReloadScheduled && (
        <InlineNotification
          kind="success"
          role="status"
          lowContrast
          hideCloseButton
          title={t('ReloadScheduled')}
          statusIconDescription={t('SuccessIconDescription')}
        />
      )}
      {hasReloadError && <ErrorNotification title={t('ReloadFailed')} />}
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {!result && !hasLoadError && (
        <DataTableSkeleton
          aria-label={t('Loading')}
          columnCount={SKELETON_COLUMN_COUNT}
          showHeader={false}
          showToolbar={false}
        />
      )}
      {result && (
        <ImportBatchesTable
          davky={result.items}
          totalCount={result.totalCount}
          isReloading={isReloading}
          onReload={onReload}
        />
      )}
    </Stack>
  );
};
