import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo } from 'react';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import {
  formatDate,
  formatServerDateTime,
} from '../../../../shared/utils/date';
import { formatPacientName } from '../../utils/formatPacientName';
import { getImportZaznamId } from '../../utils/getImportZaznamId';
import { localizeImportStav } from '../../utils/localizeImport';
import { ImportStavStatus } from '../ImportStavStatus/ImportStavStatus';

const RESULT_MAX_LINES = 2;

type ImportHistoryTableProps = {
  zaznamy: Array<ImportZaznam>;
  onOpenSerie: (serieId: number) => void;
};

export const ImportHistoryTable: React.FC<ImportHistoryTableProps> = ({
  zaznamy,
  onOpenSerie,
}) => {
  const { t } = useImportTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<ImportZaznam>>>(
    () => [
      {
        id: 'stav',
        header: t('ColumnStav'),
        getValue: (zaznam) => localizeImportStav(zaznam.stav),
        renderCell: (zaznam) => <ImportStavStatus stav={zaznam.stav} />,
        width: 170,
      },
      {
        id: 'rodneCislo',
        header: t('ColumnRodneCislo'),
        getValue: (zaznam) => zaznam.rodneCislo,
        width: 120,
      },
      {
        id: 'pacient',
        header: t('ColumnPacient'),
        getValue: formatPacientName,
        minWidth: 170,
      },
      {
        id: 'kurz',
        header: t('ColumnKurz'),
        getValue: (zaznam) => zaznam.courseId,
        width: 80,
      },
      {
        id: 'ctSim',
        header: t('ColumnCtSim'),
        getValue: (zaznam) => zaznam.ctSimDatum,
        renderCell: (zaznam) => formatDate(zaznam.ctSimDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'vysledek',
        header: t('ColumnVysledek'),
        getValue: (zaznam) => zaznam.vysledek,
        renderCell: (zaznam) => (
          <Text maxLines={RESULT_MAX_LINES}>
            {zaznam.vysledek ?? t('NoValue')}
          </Text>
        ),
        minWidth: 320,
      },
      {
        id: 'zdroj',
        header: t('ColumnZdroj'),
        getValue: (zaznam) => zaznam.zdroj,
        width: 80,
      },
      {
        id: 'davka',
        header: t('ColumnDavka'),
        getValue: (zaznam) => zaznam.davkaID,
        minWidth: 170,
      },
      {
        id: 'prijato',
        header: t('ColumnPrijato'),
        getValue: (zaznam) => zaznam.prijatoDatumCas,
        renderCell: (zaznam) =>
          formatServerDateTime(zaznam.prijatoDatumCas) ?? t('NoValue'),
        width: 140,
      },
      {
        id: 'zpracovano',
        header: t('ColumnZpracovano'),
        getValue: (zaznam) => zaznam.zpracovanoDatumCas,
        renderCell: (zaznam) =>
          formatServerDateTime(zaznam.zpracovanoDatumCas) ?? t('NoValue'),
        width: 140,
      },
      {
        id: 'zpracoval',
        header: t('ColumnZpracoval'),
        getValue: (zaznam) => zaznam.zpracovalKym,
        renderCell: (zaznam) => zaznam.zpracovalKym ?? t('NoValue'),
        width: 100,
      },
    ],
    [t]
  );

  return (
    <DataTable
      ariaLabel={t('HistoryTitle')}
      columns={columns}
      rows={zaznamy}
      getRowId={getImportZaznamId}
      emptyText={t('NoRecords')}
      onRowClick={({ serieID: serieId }) => {
        if (serieId !== undefined) {
          onOpenSerie(serieId);
        }
      }}
    />
  );
};
