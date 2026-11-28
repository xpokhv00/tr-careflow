import addIcon from '@ui5/webcomponents-icons/dist/add.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { useMemo } from 'react';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getPacientDetailPath } from '../../../../routes';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { RouterLink } from '../../../../shared/components/RouterLink/RouterLink';
import { TableToolbar } from '../../../../shared/components/TableToolbar/TableToolbar';
import { useStableCallback } from '../../../../shared/hooks/useStableCallback';
import { formatDate } from '../../../../shared/utils/date';
import {
  PlanovaniStatus,
  ZakresleniStatus,
} from '../../../Serie/components/SerieList/SerieStatusCells';
import { SerieStavButton } from '../../../Serie/components/SerieList/SerieStavButton';
import { splitPacientName } from '../../utils/splitPacientName';

type PacientTableProps = {
  series: Array<SerieListItem>;
  totalCount: number;
  selectedPacientId: number | undefined;
  pageSize: number;
  onCreate: () => void;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const PacientTable: React.FC<PacientTableProps> = ({
  series,
  totalCount,
  selectedPacientId,
  pageSize,
  onCreate,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = usePacientTranslation();
  // DataTable needs the same `columns` array on every render, while the
  // container passes a new handler on each of them.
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
        id: 'lastName',
        header: t('ColumnLastName'),
        getValue: (serie) => splitPacientName(serie.pacientFullName).lastName,
        renderCell: (serie) => (
          <RouterLink
            to={getPacientDetailPath(serie.pacientID)}
            accessibleName={t('OpenPacientDetail', {
              name: serie.pacientFullName,
            })}
          >
            {splitPacientName(serie.pacientFullName).lastName}
          </RouterLink>
        ),
        minWidth: 150,
      },
      {
        id: 'firstName',
        header: t('ColumnFirstName'),
        getValue: (serie) => splitPacientName(serie.pacientFullName).firstName,
        minWidth: 110,
      },
      {
        id: 'name',
        header: t('ColumnSerie'),
        getValue: (serie) => serie.name,
        width: 80,
      },
      {
        id: 'stazeno',
        header: t('ColumnStazeno'),
        getValue: (serie) => serie.workflow.step2Stazeni.uzivatel?.fullName,
        renderCell: (serie) =>
          serie.workflow.step2Stazeni.uzivatel?.fullName ?? t('NoValue'),
        width: 130,
      },
      {
        id: 'lekar',
        header: t('ColumnPlanujiciLekar'),
        getValue: (serie) => serie.workflow.step3Konturace.uzivatel?.fullName,
        renderCell: (serie) =>
          serie.workflow.step3Konturace.uzivatel?.fullName ?? t('NoValue'),
        width: 150,
      },
      {
        id: 'ctSim',
        header: t('ColumnSimulace'),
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
        width: 150,
      },
      {
        id: 'stav',
        header: t('ColumnStav'),
        getValue: (serie) => Number(serie.archivovano),
        renderCell: (serie) => (
          <SerieStavButton serie={serie} onToggle={toggleStatus} />
        ),
        width: 100,
      },
    ],
    [t, toggleStatus]
  );
  // DataTable needs the same array until the page of the list or the open
  // patient changes.
  const navigatedRowIds = useMemo(
    () =>
      selectedPacientId === undefined
        ? undefined
        : series
            .filter((serie) => serie.pacientID === selectedPacientId)
            .map(getSerieRowId),
    [series, selectedPacientId]
  );

  return (
    <>
      <TableToolbar title={t('RecordsWithCount', { count: totalCount })}>
        <Button design="Emphasized" icon={addIcon} onClick={onCreate}>
          {t('NewPacient')}
        </Button>
      </TableToolbar>
      <DataTable
        ariaLabel={t('PacientListTitle')}
        columns={columns}
        rows={series}
        getRowId={getSerieRowId}
        emptyText={t('NoPacientFound')}
        maxVisibleRows={pageSize}
        navigatedRowIds={navigatedRowIds}
        onRowClick={onOpen}
      />
    </>
  );
};

function getSerieRowId({ serieID: serieId }: SerieListItem): string {
  return String(serieId);
}
