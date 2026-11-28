import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import type { ImportStav, ImportZaznam } from '../../../../api/import';
import type { PagedResult } from '../../../../api/types';
import { useImportTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { SPACE } from '../../../../shared/utils/space';
import { IMPORT_STAVY, parseImportStav } from '../../utils/importStavy';
import { localizeImportStav } from '../../utils/localizeImport';
import { ImportHistoryTable } from './ImportHistoryTable';

const STAV_FILTER_ID = 'import-history-stav';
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
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <FlexBox alignItems="Center" gap={SPACE.tiny}>
        <Label for={STAV_FILTER_ID} showColon>
          {t('FilterStav')}
        </Label>
        <Select
          id={STAV_FILTER_ID}
          value={stav ?? ALL_STAVY_VALUE}
          onChange={({ detail }) =>
            onStavChange(
              parseImportStav(detail.selectedOption.value ?? ALL_STAVY_VALUE)
            )
          }
        >
          <Option value={ALL_STAVY_VALUE}>{t('FilterStavAll')}</Option>
          {IMPORT_STAVY.map((option) => (
            <Option key={option} value={option}>
              {localizeImportStav(option)}
            </Option>
          ))}
        </Select>
      </FlexBox>
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {!result && !hasLoadError && <LoadingIndicator />}
      {result && (
        <ImportHistoryTable zaznamy={result.items} onOpenSerie={onOpenSerie} />
      )}
    </FlexBox>
  );
};
