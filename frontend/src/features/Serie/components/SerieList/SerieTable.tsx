import { useMemo } from 'react';
import type { SerieExportFormat } from '../../../../api/exports';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { RouterLink } from '../../../../shared/components/RouterLink/RouterLink';
import { useStableCallback } from '../../../../shared/hooks/useStableCallback';
import { formatDate } from '../../../../shared/utils/date';
import {
  OvsStatus,
  PlanovaniStatus,
  WorkflowTag,
  ZakresleniStatus,
} from './SerieStatusCells';
import { SerieStavButton } from './SerieStavButton';
import { SerieTableHeader } from './SerieTableHeader';

type SerieTableProps = {
  series: Array<SerieListItem>;
  totalCount: number;
  selectedSerieId: number | undefined;
  today: Date;
  pageSize: number;
  isExporting: boolean;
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
  pageSize,
  isExporting,
  onExport,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();
  // DataTable needs the same `columns` array on every render, while the
  // container passes a new `today` and a new handler on each of them.
  const getToday = useStableCallback(() => today);
  const toggleStatus = useStableCallback(onToggleStatus);
  const columns = useMemo<Array<DataTableColumn<SerieListItem>>>(
    () => [
      {
        id: 'rodneCislo',
        header: t('ColumnRodneCislo'),
        getValue: (serie) => serie.rodneCislo,
        width: 120,
      },
      {
        id: 'pacient',
        header: t('ColumnPacient'),
        getValue: (serie) => serie.pacientFullName,
        minWidth: 160,
      },
      {
        id: 'name',
        header: t('ColumnSerie'),
        getValue: (serie) => serie.name,
        renderCell: (serie) => (
          <RouterLink
            to={getSerieDetailPath(serie.serieID)}
            accessibleName={t('OpenSerieDetail', { name: serie.name })}
          >
            {serie.name}
          </RouterLink>
        ),
        minWidth: 100,
      },
      {
        id: 'stazeno',
        header: t('ColumnStazeno'),
        getValue: (serie) => serie.workflow.step2Stazeni.uzivatel?.fullName,
        renderCell: (serie) =>
          serie.workflow.step2Stazeni.uzivatel?.fullName ?? t('NoValue'),
        width: 150,
      },
      {
        id: 'lekar',
        header: t('ColumnLekar'),
        getValue: (serie) => serie.workflow.step3Konturace.uzivatel?.fullName,
        renderCell: (serie) =>
          serie.workflow.step3Konturace.uzivatel?.fullName ?? t('NoValue'),
        width: 150,
      },
      {
        id: 'ctSim',
        header: t('ColumnCtSim'),
        getValue: (serie) => serie.ctSimDatum,
        renderCell: (serie) => formatDate(serie.ctSimDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'zahajeni',
        header: t('ColumnZahajeni'),
        getValue: (serie) => serie.zahajeniDatum,
        renderCell: (serie) => formatDate(serie.zahajeniDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'ovs',
        header: t('ColumnOvs'),
        getValue: (serie) => serie.ovs,
        renderCell: (serie) => <OvsStatus serie={serie} today={getToday()} />,
        width: 210,
      },
      {
        id: 'zakresleni',
        header: t('ColumnZakresleni'),
        getValue: (serie) => serie.zakresleniDatum,
        renderCell: (serie) => <ZakresleniStatus serie={serie} />,
        width: 120,
      },
      {
        id: 'planuje',
        header: t('ColumnPlanuje'),
        getValue: (serie) => serie.workflow.step5Planovani.uzivatel?.fullName,
        renderCell: (serie) => <PlanovaniStatus serie={serie} />,
        width: 160,
      },
      {
        id: 'workflow',
        header: t('ColumnWorkflow'),
        getValue: (serie) => serie.workflow.completedSteps,
        renderCell: (serie) => <WorkflowTag workflow={serie.workflow} />,
        width: 100,
      },
      {
        id: 'stav',
        header: t('ColumnStav'),
        getValue: (serie) => Number(serie.archivovano),
        renderCell: (serie) => (
          <SerieStavButton serie={serie} onToggle={toggleStatus} />
        ),
        width: 110,
      },
    ],
    [t, getToday, toggleStatus]
  );

  return (
    <DataTable
      ariaLabel={t('SerieListTitle')}
      header={
        <SerieTableHeader
          totalCount={totalCount}
          isExporting={isExporting}
          onExport={onExport}
          onCreate={onCreate}
        />
      }
      columns={columns}
      rows={series}
      getRowId={getSerieRowId}
      emptyText={t('NoSerieFound')}
      maxVisibleRows={pageSize}
      navigatedRowId={
        selectedSerieId === undefined ? undefined : String(selectedSerieId)
      }
      onRowClick={onOpen}
    />
  );
};

function getSerieRowId({ serieID: serieId }: SerieListItem): string {
  return String(serieId);
}
