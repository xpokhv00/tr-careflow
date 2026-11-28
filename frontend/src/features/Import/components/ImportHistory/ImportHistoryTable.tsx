import {
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import { useState } from 'react';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import { formatPacientName } from '../../utils/formatPacientName';
import { localizeImportStav } from '../../utils/localizeImport';
import { ImportHistoryRow } from './ImportHistoryRow';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };

type SortableRow = {
  id: string;
  [column: string]: string;
};

type ImportHistoryTableProps = {
  zaznamy: Array<ImportZaznam>;
  totalCount: number;
  onOpenSerie: (serieId: number) => void;
};

export const ImportHistoryTable: React.FC<ImportHistoryTableProps> = ({
  zaznamy,
  totalCount,
  onOpenSerie,
}) => {
  const { t, i18n } = useImportTranslation();
  const [requestedPaging, setRequestedPaging] = useState(DEFAULT_PAGING);
  const paging = clampPaging(requestedPaging, zaznamy.length);
  const zaznamyById = new Map(
    zaznamy.map((zaznam) => [String(zaznam.importZaznamID), zaznam])
  );
  const headers = [
    { key: 'stav', header: t('ColumnStav') },
    { key: 'rodneCislo', header: t('ColumnRodneCislo') },
    { key: 'pacient', header: t('ColumnPacient') },
    { key: 'kurz', header: t('ColumnKurz') },
    { key: 'ctSim', header: t('ColumnCtSim') },
    { key: 'vysledek', header: t('ColumnVysledek') },
    { key: 'zdroj', header: t('ColumnZdroj') },
    { key: 'davka', header: t('ColumnDavka') },
    { key: 'prijato', header: t('ColumnPrijato') },
    { key: 'zpracovano', header: t('ColumnZpracovano') },
    { key: 'zpracoval', header: t('ColumnZpracoval') },
  ];

  return (
    <>
      <DataTable
        rows={zaznamy.map(toSortableRow)}
        headers={headers}
        locale={i18n.language}
        isSortable
      >
        {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
          <TableContainer
            title={t('HistoryTitle')}
            description={t('RecordsWithCount', { count: totalCount })}
          >
            <Table {...getTableProps()} aria-label={t('HistoryTitle')}>
              <TableHead>
                <TableRow>
                  {tableHeaders.map((header) => {
                    const { key, ...headerProps } = getHeaderProps({ header });
                    return (
                      <TableHeader
                        key={key}
                        {...headerProps}
                        translateWithId={translateSortDescription}
                      >
                        {header.header}
                      </TableHeader>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={headers.length}>
                      {t('NoRecords')}
                    </TableCell>
                  </TableRow>
                )}
                {getPageItems(rows, paging).map(({ id }) => {
                  const zaznam = zaznamyById.get(id);
                  return (
                    zaznam && (
                      <ImportHistoryRow
                        key={id}
                        zaznam={zaznam}
                        onOpenSerie={onOpenSerie}
                      />
                    )
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DataTable>
      <TablePagination
        page={paging.page}
        pageSize={paging.pageSize}
        totalItems={zaznamy.length}
        onChange={setRequestedPaging}
      />
    </>
  );
};

function toSortableRow(zaznam: ImportZaznam): SortableRow {
  return {
    id: String(zaznam.importZaznamID),
    stav: localizeImportStav(zaznam.stav),
    rodneCislo: zaznam.rodneCislo,
    pacient: formatPacientName(zaznam),
    kurz: zaznam.courseId,
    ctSim: zaznam.ctSimDatum ?? '',
    vysledek: zaznam.vysledek ?? '',
    zdroj: zaznam.zdroj,
    davka: zaznam.davkaID,
    prijato: zaznam.prijatoDatumCas,
    zpracovano: zaznam.zpracovanoDatumCas ?? '',
    zpracoval: zaznam.zpracovalKym ?? '',
  };
}
