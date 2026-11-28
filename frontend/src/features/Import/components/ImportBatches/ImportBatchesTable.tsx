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
import type { ImportDavka } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { TablePagination } from '../../../../shared/components/TablePagination/TablePagination';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import { clampPaging, getPageItems } from '../../../../shared/utils/paging';
import type { Paging } from '../../../../shared/utils/paging';
import { getReloadableDavkaIds } from '../../utils/importDavky';
import {
  localizeImportDavkaStav,
  localizeImportDavkaTyp,
} from '../../utils/localizeImport';
import { ImportBatchesRow } from './ImportBatchesRow';

const DEFAULT_PAGING: Paging = { page: 1, pageSize: 20 };

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type ImportBatchesTableProps = {
  davky: Array<ImportDavka>;
  totalCount: number;
  isReloading: boolean;
  onReload: (davka: ImportDavka) => void;
};

export const ImportBatchesTable: React.FC<ImportBatchesTableProps> = ({
  davky,
  totalCount,
  isReloading,
  onReload,
}) => {
  const { t, i18n } = useImportTranslation();
  const [requestedPaging, setRequestedPaging] = useState(DEFAULT_PAGING);
  const paging = clampPaging(requestedPaging, davky.length);
  const davkyById = new Map(
    davky.map((davka) => [String(davka.importDavkaID), davka])
  );
  const reloadableIds = getReloadableDavkaIds(davky);
  const headers = [
    { key: 'prijato', header: t('ColumnPrijato') },
    { key: 'zdroj', header: t('ColumnZdroj') },
    { key: 'typ', header: t('ColumnTyp') },
    { key: 'davka', header: t('ColumnDavkaSoubor') },
    { key: 'stav', header: t('ColumnStav') },
    { key: 'celkem', header: t('ColumnPocetZaznamu') },
    { key: 'nove', header: t('ColumnPocetNovych') },
    { key: 'aktualizovane', header: t('ColumnPocetAktualizovanych') },
    { key: 'ignorovane', header: t('ColumnPocetIgnorovanych') },
    { key: 'chybne', header: t('ColumnPocetChyb') },
    { key: 'cekajici', header: t('ColumnPocetCekajicich') },
    { key: 'details', header: t('ColumnChybaSoubor') },
    { key: 'actions', header: t('ColumnActions'), isSortable: false },
  ];

  return (
    <>
      <DataTable
        rows={davky.map(toSortableRow)}
        headers={headers}
        locale={i18n.language}
        isSortable
      >
        {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
          <TableContainer
            title={t('BatchesTitle')}
            description={t('BatchesWithCount', { count: totalCount })}
          >
            <Table {...getTableProps()} aria-label={t('BatchesTitle')}>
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
                      {t('NoBatches')}
                    </TableCell>
                  </TableRow>
                )}
                {getPageItems(rows, paging).map(({ id }) => {
                  const davka = davkyById.get(id);
                  return (
                    davka && (
                      <ImportBatchesRow
                        key={id}
                        davka={davka}
                        canReload={reloadableIds.has(davka.importDavkaID)}
                        isReloading={isReloading}
                        onReload={onReload}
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
        totalItems={davky.length}
        onChange={setRequestedPaging}
      />
    </>
  );
};

function toSortableRow(davka: ImportDavka): SortableRow {
  return {
    id: String(davka.importDavkaID),
    prijato: davka.prijatoDatumCas,
    zdroj: davka.zdroj,
    typ: localizeImportDavkaTyp(davka.typ),
    davka: davka.davkaID,
    stav: localizeImportDavkaStav(davka.stav),
    celkem: davka.pocetZaznamu,
    nove: davka.pocetNovych,
    aktualizovane: davka.pocetAktualizovanych,
    ignorovane: davka.pocetIgnorovanych,
    chybne: davka.pocetChyb,
    cekajici: davka.pocetCekajicich,
    details: davka.chyba ?? '',
  };
}
