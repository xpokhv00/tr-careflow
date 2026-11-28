import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import type { ImportDavka } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { SPACE } from '../../../../shared/utils/space';
import { ImportBatchesTable } from './ImportBatchesTable';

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
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <MessageStrip design="Information" hideCloseButton>
        {t('BatchesInfo')}
      </MessageStrip>
      {isReloadScheduled && (
        <div role="status">
          <MessageStrip design="Positive" hideCloseButton>
            {t('ReloadScheduled')}
          </MessageStrip>
        </div>
      )}
      {hasReloadError && <ErrorNotification title={t('ReloadFailed')} />}
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {!result && !hasLoadError && <LoadingIndicator />}
      {result && (
        <ImportBatchesTable
          davky={result.items}
          isReloading={isReloading}
          onReload={onReload}
        />
      )}
    </FlexBox>
  );
};
