import {
  DataTable,
  Table,
  TableBody,
  TableExpandHeader,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { Kurz } from '../../../../api/kurz';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import { PacientSerieRow } from './PacientSerieRow';

const EXPAND_COLUMN_COUNT = 1;

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type PacientSerieTableProps = {
  series: Array<SerieListItem>;
  expandedSerieId: number | undefined;
  expandedKurzy: Array<Kurz> | undefined;
  hasKurzyError: boolean;
  onToggleKurzy: (serie: SerieListItem) => void;
};

export const PacientSerieTable: React.FC<PacientSerieTableProps> = ({
  series,
  expandedSerieId,
  expandedKurzy,
  hasKurzyError,
  onToggleKurzy,
}) => {
  const { t, i18n } = usePacientTranslation();
  const seriesById = new Map(
    series.map((serie) => [String(serie.serieID), serie])
  );
  const headers = [
    { key: 'name', header: t('ColumnSerie') },
    { key: 'ctSim', header: t('ColumnCtSim') },
    { key: 'zahajeni', header: t('ColumnZahajeni') },
    { key: 'workflow', header: t('ColumnWorkflow') },
  ];

  if (series.length === 0) {
    return <p>{t('NoSerieFound')}</p>;
  }

  return (
    <DataTable
      rows={series.map(toSortableRow)}
      headers={headers}
      locale={i18n.language}
      isSortable
    >
      {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
        <Table {...getTableProps()} aria-label={t('SerieListTitle')}>
          <TableHead>
            <TableRow>
              <TableExpandHeader />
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
            {rows.map(({ id }) => {
              const serie = seriesById.get(id);
              return (
                serie && (
                  <PacientSerieRow
                    key={id}
                    serie={serie}
                    columnCount={headers.length + EXPAND_COLUMN_COUNT}
                    isExpanded={serie.serieID === expandedSerieId}
                    kurzy={expandedKurzy}
                    hasKurzyError={hasKurzyError}
                    onToggleKurzy={onToggleKurzy}
                  />
                )
              );
            })}
          </TableBody>
        </Table>
      )}
    </DataTable>
  );
};

function toSortableRow(serie: SerieListItem): SortableRow {
  return {
    id: String(serie.serieID),
    name: serie.name,
    ctSim: serie.ctSimDatum ?? '',
    zahajeni: serie.zahajeniDatum ?? '',
    workflow: serie.workflow.completedSteps,
  };
}
