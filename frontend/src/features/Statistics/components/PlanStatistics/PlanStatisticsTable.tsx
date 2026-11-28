import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { ObjectStatus } from '@ui5/webcomponents-react/ObjectStatus';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import { useMemo } from 'react';
import type { PlanStatistics } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { SPACE } from '../../../../shared/utils/space';
import { toPlanTableRows } from '../../utils/planStatistics';
import type { PlanTableRow } from '../../utils/planStatistics';

const NAME_COLUMN_MIN_WIDTH_PX = 180;
const COUNT_COLUMN_MIN_WIDTH_PX = 80;
const UNFILLED_COLUMN_MIN_WIDTH_PX = 112;
const NO_COUNT = 0;

type PlanStatisticsTableProps = {
  title: string;
  statistics: PlanStatistics;
};

export const PlanStatisticsTable: React.FC<PlanStatisticsTableProps> = ({
  title,
  statistics,
}) => {
  const { t } = useStatisticsTranslation();
  const { techniky } = statistics;
  // DataTable needs the same `rows` and `columns` arrays on every render.
  const rows = useMemo(() => toPlanTableRows(statistics), [statistics]);
  const columns = useMemo<Array<DataTableColumn<PlanTableRow>>>(() => {
    const getName = (row: PlanTableRow): string =>
      row.isTotal ? t('PlanTotalRow') : row.jmeno;
    const emphasizeTotal = (
      row: PlanTableRow,
      value: string | number
    ): React.ReactNode => (row.isTotal ? <strong>{value}</strong> : value);

    return [
      {
        id: 'jmeno',
        header: t('PlanColumnJmeno'),
        getValue: getName,
        renderCell: (row) => emphasizeTotal(row, getName(row)),
        minWidth: NAME_COLUMN_MIN_WIDTH_PX,
        isSortable: false,
      },
      ...techniky.map((technika): DataTableColumn<PlanTableRow> => ({
        id: `technika-${technika}`,
        header: technika,
        getValue: (row) => row.technikyCounts[technika] ?? NO_COUNT,
        renderCell: (row) =>
          emphasizeTotal(row, row.technikyCounts[technika] ?? NO_COUNT),
        minWidth: COUNT_COLUMN_MIN_WIDTH_PX,
        align: 'center',
        isSortable: false,
      })),
      {
        id: 'nevyplneno',
        header: t('PlanColumnNevyplneno'),
        getValue: (row) => row.nevyplneno,
        renderCell: (row) =>
          row.nevyplneno > NO_COUNT ? (
            <ObjectStatus
              state="Negative"
              stateAnnouncementText={t('PlanColumnNevyplneno')}
            >
              {row.nevyplneno}
            </ObjectStatus>
          ) : (
            row.nevyplneno
          ),
        minWidth: UNFILLED_COLUMN_MIN_WIDTH_PX,
        align: 'center',
        isSortable: false,
      },
      {
        id: 'celkem',
        header: t('Total'),
        getValue: (row) => row.celkem,
        renderCell: (row) => <strong>{row.celkem}</strong>,
        minWidth: COUNT_COLUMN_MIN_WIDTH_PX,
        align: 'center',
        isHighlighted: true,
        isSortable: false,
      },
    ];
  }, [t, techniky]);

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <Title level="H2" size="H5">
        {title}
      </Title>
      <Text>{t('PlanDescription')}</Text>
      <DataTable
        ariaLabel={title}
        columns={columns}
        rows={rows}
        getRowId={getPlanTableRowId}
        emptyText={t('PlanNoData')}
        maxVisibleRows={rows.length}
        isCompact
      />
    </FlexBox>
  );
};

function getPlanTableRowId({ id }: PlanTableRow): string {
  return id;
}
