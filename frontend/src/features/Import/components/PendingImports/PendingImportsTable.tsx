import {
  DataTable,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableSelectAll,
  TableSelectRow,
} from '@carbon/react';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import type { ImportActionKind } from '../../hooks/useImportAction';
import { formatPacientName } from '../../utils/formatPacientName';
import { localizeImportPreview } from '../../utils/localizeImport';
import { PendingImportsActions } from './PendingImportsActions';
import { PendingImportsRow } from './PendingImportsRow';

const SELECTION_COLUMN_COUNT = 1;

type SortableRow = {
  id: string;
  [column: string]: string;
};

type PendingImportsTableProps = {
  zaznamy: Array<ImportZaznam>;
  totalCount: number;
  pendingAction: ImportActionKind | undefined;
  onConfirm: (zaznamy: Array<ImportZaznam>) => void;
  onReject: (zaznamy: Array<ImportZaznam>) => void;
  onRefresh: () => void;
};

export const PendingImportsTable: React.FC<PendingImportsTableProps> = ({
  zaznamy,
  totalCount,
  pendingAction,
  onConfirm,
  onReject,
  onRefresh,
}) => {
  const { t, i18n } = useImportTranslation();
  const zaznamyById = new Map(
    zaznamy.map((zaznam) => [String(zaznam.importZaznamID), zaznam])
  );
  const headers = [
    { key: 'rodneCislo', header: t('ColumnRodneCislo') },
    { key: 'pacient', header: t('ColumnPacient') },
    { key: 'kurz', header: t('ColumnKurz') },
    { key: 'ctSim', header: t('ColumnCtSim') },
    { key: 'preview', header: t('ColumnPreview') },
    { key: 'zdroj', header: t('ColumnZdroj') },
    { key: 'davka', header: t('ColumnDavka') },
    { key: 'prijato', header: t('ColumnPrijato') },
  ];
  const pickZaznamy = (rows: Array<{ id: string }>): Array<ImportZaznam> =>
    rows.flatMap(({ id }) => zaznamyById.get(id) ?? []);

  return (
    <DataTable
      rows={zaznamy.map(toSortableRow)}
      headers={headers}
      locale={i18n.language}
      isSortable
    >
      {({
        rows,
        headers: tableHeaders,
        selectedRows,
        getHeaderProps,
        getTableProps,
        getSelectionProps,
      }) => (
        <Stack gap={5}>
          <PendingImportsActions
            selectedCount={selectedRows.length}
            pendingAction={pendingAction}
            onConfirm={() => onConfirm(pickZaznamy(selectedRows))}
            onReject={() => onReject(pickZaznamy(selectedRows))}
            onRefresh={onRefresh}
          />
          <TableContainer
            title={t('PendingTitle')}
            description={t('RecordsWithCount', { count: totalCount })}
          >
            <Table {...getTableProps()} aria-label={t('PendingTitle')}>
              <TableHead>
                <TableRow>
                  <TableSelectAll
                    {...getSelectionProps()}
                    aria-label={t('SelectAllRecords')}
                  />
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
                    <TableCell
                      colSpan={headers.length + SELECTION_COLUMN_COUNT}
                    >
                      {t('NoPendingRecords')}
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((row) => {
                  const zaznam = zaznamyById.get(row.id);
                  return (
                    zaznam && (
                      <PendingImportsRow
                        key={row.id}
                        zaznam={zaznam}
                        isSelected={row.isSelected ?? false}
                        selectCell={
                          <TableSelectRow
                            {...getSelectionProps({ row })}
                            aria-label={t('SelectRecord', {
                              pacient: formatPacientName(zaznam),
                              kurz: zaznam.courseId,
                            })}
                          />
                        }
                      />
                    )
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      )}
    </DataTable>
  );
};

function toSortableRow(zaznam: ImportZaznam): SortableRow {
  return {
    id: String(zaznam.importZaznamID),
    rodneCislo: zaznam.rodneCislo,
    pacient: formatPacientName(zaznam),
    kurz: zaznam.courseId,
    ctSim: zaznam.ctSimDatum ?? '',
    preview: localizeImportPreview(zaznam),
    zdroj: zaznam.zdroj,
    davka: zaznam.davkaID,
    prijato: zaznam.prijatoDatumCas,
  };
}
