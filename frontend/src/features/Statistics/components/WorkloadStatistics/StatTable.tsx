import { useMemo } from 'react';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import type { StatRow } from '../../utils/statItems';

const NAME_COLUMN_MIN_WIDTH_PX = 160;
const COUNT_COLUMN_WIDTH_PX = 96;

type StatTableProps = {
  title: string;
  rows: Array<StatRow>;
};

export const StatTable: React.FC<StatTableProps> = ({ title, rows }) => {
  const { t } = useStatisticsTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<StatRow>>>(
    () => [
      {
        id: 'label',
        header: t('StatColumnName'),
        getValue: (row) => row.label,
        minWidth: NAME_COLUMN_MIN_WIDTH_PX,
        isSortable: false,
      },
      {
        id: 'count',
        header: t('StatColumnCount'),
        getValue: (row) => row.count,
        width: COUNT_COLUMN_WIDTH_PX,
        align: 'end',
        isSortable: false,
      },
    ],
    [t]
  );

  return (
    <DataTable
      ariaLabel={title}
      columns={columns}
      rows={rows}
      getRowId={getStatRowKey}
      emptyText={t('StatNoData')}
      maxVisibleRows={rows.length}
      isCompact
    />
  );
};

function getStatRowKey({ key }: StatRow): string {
  return key;
}
