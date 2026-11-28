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
import type { SerieExportFormat } from '../../../../api/exports';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import { SerieTableRow } from './SerieTableRow';
import { SerieTableToolbar } from './SerieTableToolbar';

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type SerieTableProps = {
  series: Array<SerieListItem>;
  totalCount: number;
  selectedSerieId: number | undefined;
  today: Date;
  search: string;
  isExporting: boolean;
  onSearchChange: (search: string) => void;
  onExport: (format: SerieExportFormat) => void;
  onCreate: () => void;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const SerieTable: React.FC<SerieTableProps> = ({
  series,
  totalCount,
  selectedSerieId,
  today,
  search,
  isExporting,
  onSearchChange,
  onExport,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t, i18n } = useSerieTranslation();
  const seriesById = new Map(
    series.map((serie) => [String(serie.serieID), serie])
  );
  const headers = [
    { key: 'rodneCislo', header: t('ColumnRodneCislo') },
    { key: 'pacient', header: t('ColumnPacient') },
    { key: 'name', header: t('ColumnSerie') },
    { key: 'stazeno', header: t('ColumnStazeno') },
    { key: 'lekar', header: t('ColumnLekar') },
    { key: 'ctSim', header: t('ColumnCtSim') },
    { key: 'zahajeni', header: t('ColumnZahajeni') },
    { key: 'ovs', header: t('ColumnOvs') },
    { key: 'zakresleni', header: t('ColumnZakresleni') },
    { key: 'planuje', header: t('ColumnPlanuje') },
    { key: 'workflow', header: t('ColumnWorkflow') },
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
          title={t('SerieListTitle')}
          description={t('RecordsWithCount', { count: totalCount })}
        >
          <SerieTableToolbar
            search={search}
            isExporting={isExporting}
            onSearchChange={onSearchChange}
            onExport={onExport}
            onCreate={onCreate}
          />
          <Table {...getTableProps()} aria-label={t('SerieListTitle')}>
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
                    {t('NoSerieFound')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map(({ id }) => {
                const serie = seriesById.get(id);
                return (
                  serie && (
                    <SerieTableRow
                      key={id}
                      serie={serie}
                      isSelected={serie.serieID === selectedSerieId}
                      today={today}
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
  return {
    id: String(serie.serieID),
    rodneCislo: serie.rodneCislo,
    pacient: serie.pacientFullName,
    name: serie.name,
    stazeno: workflow.step2Stazeni.uzivatel?.fullName ?? '',
    lekar: workflow.step3Konturace.uzivatel?.fullName ?? '',
    ctSim: serie.ctSimDatum ?? '',
    zahajeni: serie.zahajeniDatum ?? '',
    ovs: serie.ovs ?? '',
    zakresleni: serie.zakresleniDatum ?? '',
    planuje: workflow.step5Planovani.uzivatel?.fullName ?? '',
    workflow: workflow.completedSteps,
    stav: Number(serie.archivovano),
  };
}
