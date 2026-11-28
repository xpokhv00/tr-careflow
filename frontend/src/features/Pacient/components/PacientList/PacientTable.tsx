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
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import { splitPacientName } from '../../utils/splitPacientName';
import { PacientTableRow } from './PacientTableRow';
import { PacientTableToolbar } from './PacientTableToolbar';

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type PacientTableProps = {
  series: Array<SerieListItem>;
  totalCount: number;
  selectedPacientId: number | undefined;
  search: string;
  onSearchChange: (search: string) => void;
  onCreate: () => void;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const PacientTable: React.FC<PacientTableProps> = ({
  series,
  totalCount,
  selectedPacientId,
  search,
  onSearchChange,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t, i18n } = usePacientTranslation();
  const seriesById = new Map(
    series.map((serie) => [String(serie.serieID), serie])
  );
  const headers = [
    { key: 'rodneCislo', header: t('ColumnRodneCislo') },
    { key: 'lastName', header: t('ColumnLastName') },
    { key: 'firstName', header: t('ColumnFirstName') },
    { key: 'name', header: t('ColumnSerie') },
    { key: 'stazeno', header: t('ColumnStazeno') },
    { key: 'lekar', header: t('ColumnPlanujiciLekar') },
    { key: 'ctSim', header: t('ColumnSimulace') },
    { key: 'zahajeni', header: t('ColumnZahajeni') },
    { key: 'zakresleni', header: t('ColumnZakresleni') },
    { key: 'planuje', header: t('ColumnPlanuje') },
    { key: 'stav', header: t('ColumnStav') },
    { key: 'actions', header: t('ColumnActions'), isSortable: false },
  ];

  return (
    <DataTable
      rows={series.map(toSortableRow)}
      headers={headers}
      locale={i18n.language}
      isSortable
    >
      {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
        <TableContainer
          title={t('PacientListTitle')}
          description={t('RecordsWithCount', { count: totalCount })}
        >
          <PacientTableToolbar
            search={search}
            onSearchChange={onSearchChange}
            onCreate={onCreate}
          />
          <Table {...getTableProps()} aria-label={t('PacientListTitle')}>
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
                    {t('NoPacientFound')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map(({ id }) => {
                const serie = seriesById.get(id);
                return (
                  serie && (
                    <PacientTableRow
                      key={id}
                      serie={serie}
                      isSelected={serie.pacientID === selectedPacientId}
                      onOpen={onOpen}
                      onToggleStatus={onToggleStatus}
                    />
                  )
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </DataTable>
  );
};

function toSortableRow(serie: SerieListItem): SortableRow {
  const { workflow } = serie;
  const { lastName, firstName } = splitPacientName(serie.pacientFullName);
  return {
    id: String(serie.serieID),
    rodneCislo: serie.rodneCislo,
    lastName,
    firstName,
    name: serie.name,
    stazeno: workflow.step2Stazeni.uzivatel?.fullName ?? '',
    lekar: workflow.step3Konturace.uzivatel?.fullName ?? '',
    ctSim: serie.ctSimDatum ?? '',
    zahajeni: serie.zahajeniDatum ?? '',
    zakresleni: serie.zakresleniDatum ?? '',
    planuje: workflow.step5Planovani.uzivatel?.fullName ?? '',
    stav: Number(serie.archivovano),
  };
}
