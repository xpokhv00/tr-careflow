import { DataTableSkeleton, Select, SelectItem, Stack } from '@carbon/react';
import type { ImportStav, ImportZaznam } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { IMPORT_STAVY, parseImportStav } from '../../utils/importStavy';
import { localizeImportStav } from '../../utils/localizeImport';
import styles from './ImportHistory.module.scss';
import { ImportHistoryTable } from './ImportHistoryTable';

const SKELETON_COLUMN_COUNT = 8;
const ALL_STAVY_VALUE = '';

type ImportHistoryProps = {
  stav: ImportStav | undefined;
  result: PagedResult<ImportZaznam> | undefined;
  hasLoadError: boolean;
  onStavChange: (stav: ImportStav | undefined) => void;
  onOpenSerie: (serieId: number) => void;
};

export const ImportHistory: React.FC<ImportHistoryProps> = ({
  stav,
  result,
  hasLoadError,
  onStavChange,
  onOpenSerie,
}) => {
  const { t } = useImportTranslation();

  return (
    <Stack gap={5}>
      <div className={styles.filter}>
        <Select
          id="import-history-stav"
          labelText={t('FilterStav')}
          value={stav ?? ALL_STAVY_VALUE}
          onChange={(event) =>
            onStavChange(parseImportStav(event.target.value))
          }
        >
          <SelectItem value={ALL_STAVY_VALUE} text={t('FilterStavAll')} />
          {IMPORT_STAVY.map((option) => (
            <SelectItem
              key={option}
              value={option}
              text={localizeImportStav(option)}
            />
          ))}
        </Select>
      </div>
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
        <ImportHistoryTable
          key={stav ?? ALL_STAVY_VALUE}
          zaznamy={result.items}
          totalCount={result.totalCount}
          onOpenSerie={onOpenSerie}
        />
      )}
    </Stack>
  );
};
