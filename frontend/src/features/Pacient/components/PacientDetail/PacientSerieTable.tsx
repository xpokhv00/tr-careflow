import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo } from 'react';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { RouterLink } from '../../../../shared/components/RouterLink/RouterLink';
import { useStableCallback } from '../../../../shared/hooks/useStableCallback';
import { formatDate } from '../../../../shared/utils/date';
import { WorkflowTag } from '../../../Serie/components/SerieList/SerieStatusCells';
import { SerieKurzyToggle } from './SerieKurzyToggle';

type PacientSerieTableProps = {
  series: Array<SerieListItem>;
  expandedSerieId: number | undefined;
  onToggleKurzy: (serie: SerieListItem) => void;
};

type SerieRow = {
  serie: SerieListItem;
  isExpanded: boolean;
};

export const PacientSerieTable: React.FC<PacientSerieTableProps> = ({
  series,
  expandedSerieId,
  onToggleKurzy,
}) => {
  const { t } = usePacientTranslation();
  // DataTable needs the same `rows` and `columns` arrays on every render. A
  // row carries whether its courses are shown, so expanding a series changes
  // the rows and leaves the columns, with the focused toggle, in place.
  const rows = useMemo<Array<SerieRow>>(
    () =>
      series.map((serie) => ({
        serie,
        isExpanded: serie.serieID === expandedSerieId,
      })),
    [series, expandedSerieId]
  );
  const toggleKurzy = useStableCallback(onToggleKurzy);
  const columns = useMemo<Array<DataTableColumn<SerieRow>>>(
    () => [
      {
        id: 'kurzy',
        header: t('ColumnKurzy'),
        getValue: () => undefined,
        renderCell: ({ serie, isExpanded }) => (
          <SerieKurzyToggle
            serie={serie}
            isExpanded={isExpanded}
            onToggle={toggleKurzy}
          />
        ),
        width: 70,
        isSortable: false,
      },
      {
        id: 'name',
        header: t('ColumnSerie'),
        getValue: ({ serie }) => serie.name,
        renderCell: ({ serie }) => (
          <RouterLink
            to={getSerieDetailPath(serie.serieID)}
            accessibleName={t('OpenSerieDetail', { name: serie.name })}
          >
            {serie.name}
          </RouterLink>
        ),
        minWidth: 160,
      },
      {
        id: 'ctSim',
        header: t('ColumnCtSim'),
        getValue: ({ serie }) => serie.ctSimDatum,
        renderCell: ({ serie }) => formatDate(serie.ctSimDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'zahajeni',
        header: t('ColumnZahajeni'),
        getValue: ({ serie }) => serie.zahajeniDatum,
        renderCell: ({ serie }) =>
          formatDate(serie.zahajeniDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'workflow',
        header: t('ColumnWorkflow'),
        getValue: ({ serie }) => serie.workflow.completedSteps,
        renderCell: ({ serie }) => <WorkflowTag workflow={serie.workflow} />,
        width: 140,
      },
    ],
    [t, toggleKurzy]
  );

  if (series.length === 0) {
    return <Text>{t('NoSerieFound')}</Text>;
  }

  return (
    <DataTable
      ariaLabel={t('SerieListTitle')}
      columns={columns}
      rows={rows}
      getRowId={getSerieRowId}
      emptyText={t('NoSerieFound')}
      maxVisibleRows={series.length}
    />
  );
};

function getSerieRowId({ serie }: SerieRow): string {
  return String(serie.serieID);
}
