import refreshIcon from '@ui5/webcomponents-icons/dist/refresh.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo } from 'react';
import type { ImportDavka } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { formatServerDateTime } from '../../../../shared/utils/date';
import { getReloadableDavkaIds } from '../../utils/importDavky';
import {
  localizeImportDavkaStav,
  localizeImportDavkaTyp,
} from '../../utils/localizeImport';
import { ImportDavkaStavStatus } from './ImportDavkaStavStatus';

const DETAILS_SEPARATOR = ' — ';
const DETAILS_MAX_LINES = 2;

type ImportBatchesTableProps = {
  davky: Array<ImportDavka>;
  isReloading: boolean;
  onReload: (davka: ImportDavka) => void;
};

export const ImportBatchesTable: React.FC<ImportBatchesTableProps> = ({
  davky,
  isReloading,
  onReload,
}) => {
  const { t } = useImportTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<ImportDavka>>>(() => {
    const reloadableIds = getReloadableDavkaIds(davky);
    const getCounts = (davka: ImportDavka): string =>
      t('BatchCounts', {
        total: davka.pocetZaznamu,
        created: davka.pocetNovych,
        updated: davka.pocetAktualizovanych,
        ignored: davka.pocetIgnorovanych,
        failed: davka.pocetChyb,
      });

    return [
      {
        id: 'prijato',
        header: t('ColumnPrijato'),
        getValue: (davka) => davka.prijatoDatumCas,
        renderCell: (davka) =>
          formatServerDateTime(davka.prijatoDatumCas) ?? t('NoValue'),
        width: 140,
      },
      {
        id: 'zdroj',
        header: t('ColumnZdroj'),
        getValue: (davka) => davka.zdroj,
        width: 80,
      },
      {
        id: 'typ',
        header: t('ColumnTyp'),
        getValue: (davka) => localizeImportDavkaTyp(davka.typ),
        width: 60,
      },
      {
        id: 'davka',
        header: t('ColumnDavkaSoubor'),
        getValue: (davka) => davka.davkaID,
        minWidth: 200,
      },
      {
        id: 'stav',
        header: t('ColumnStav'),
        getValue: (davka) => localizeImportDavkaStav(davka.stav),
        renderCell: (davka) => <ImportDavkaStavStatus stav={davka.stav} />,
        width: 170,
      },
      {
        id: 'zaznamy',
        header: t('ColumnZaznamy'),
        getValue: (davka) => davka.pocetZaznamu,
        renderCell: getCounts,
        minWidth: 230,
      },
      {
        id: 'cekajici',
        header: t('ColumnPocetCekajicich'),
        getValue: (davka) => davka.pocetCekajicich,
        width: 60,
      },
      {
        id: 'details',
        header: t('ColumnChybaSoubor'),
        getValue: getDetails,
        renderCell: (davka) => (
          <Text maxLines={DETAILS_MAX_LINES}>
            {getDetails(davka) ?? t('NoValue')}
          </Text>
        ),
        minWidth: 320,
      },
      {
        id: 'actions',
        header: t('ColumnActions'),
        getValue: () => undefined,
        renderCell: (davka) =>
          reloadableIds.has(davka.importDavkaID) && (
            <Button
              design="Transparent"
              icon={refreshIcon}
              accessibleName={t('ReloadDavkaNamed', { name: davka.davkaID })}
              disabled={isReloading}
              onClick={() => onReload(davka)}
            >
              {t('ReloadDavka')}
            </Button>
          ),
        width: 150,
        isSortable: false,
      },
    ];
  }, [t, davky, isReloading, onReload]);

  return (
    <DataTable
      ariaLabel={t('BatchesTitle')}
      columns={columns}
      rows={davky}
      getRowId={getImportDavkaId}
      emptyText={t('NoBatches')}
    />
  );
};

function getImportDavkaId({ importDavkaID }: ImportDavka): string {
  return String(importDavkaID);
}

function getDetails({ chyba, souborAkce }: ImportDavka): string | undefined {
  const details = [chyba, souborAkce].filter((detail) => detail !== undefined);
  return details.length === 0 ? undefined : details.join(DETAILS_SEPARATOR);
}
