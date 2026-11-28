import { AnalyticalTable } from '@ui5/webcomponents-react/AnalyticalTable';
import type {
  AnalyticalTableColumnDefinition,
  AnalyticalTablePropTypes,
} from '@ui5/webcomponents-react/AnalyticalTable';
import { useMemo } from 'react';
import { compareValues } from '../../utils/compareValues';
import type { ComparableValue } from '../../utils/compareValues';
import styles from './DataTable.module.css';

const ROW_HEIGHT_PX = 44;
const COMPACT_ROW_HEIGHT_PX = 32;
const DEFAULT_MAX_VISIBLE_ROWS = 15;
const MIN_VISIBLE_ROWS = 1;
const TABLE_ALIGNMENT = {
  start: 'Begin',
  center: 'Center',
  end: 'End',
} as const;

type ColumnAlignment = keyof typeof TABLE_ALIGNMENT;

export type DataTableColumn<Row> = {
  id: string;
  header: string;
  getValue: (row: Row) => ComparableValue;
  renderCell?: (row: Row) => React.ReactNode;
  renderHeader?: () => React.ReactNode;
  width?: number;
  minWidth?: number;
  align?: ColumnAlignment;
  isHighlighted?: boolean;
  isSortable?: boolean;
};

type DataTableProps<Row> = {
  ariaLabel: string;
  columns: Array<DataTableColumn<Row>>;
  rows: Array<Row>;
  getRowId: (row: Row) => string;
  emptyText: string;
  header?: React.ReactNode;
  maxVisibleRows?: number;
  isCompact?: boolean;
  navigatedRowId?: string;
  navigatedRowIds?: Array<string>;
  selectedRowIds?: Array<string>;
  onSelectionChange?: (rowIds: Array<string>) => void;
  onRowClick?: (row: Row) => void;
};

type TableRow = {
  id: string;
};

type SortableRow = {
  values: Record<string, ComparableValue>;
};

// AnalyticalTable resets its sorting, selection and column widths whenever
// `columns`, `data`, `reactTableOptions` or `selectedRowIds` is a new object,
// so they are memoized here and `columns`, `rows` and `getRowId` must be
// stable in the caller too.
export const DataTable = <Row,>({
  ariaLabel,
  columns,
  rows,
  getRowId,
  emptyText,
  header,
  maxVisibleRows = DEFAULT_MAX_VISIBLE_ROWS,
  isCompact,
  navigatedRowId,
  navigatedRowIds,
  selectedRowIds,
  onSelectionChange,
  onRowClick,
}: DataTableProps<Row>): React.ReactElement => {
  const tableColumns = useMemo(() => columns.map(toTableColumn), [columns]);
  const tableOptions = useMemo(
    () => ({ getRowId, autoResetSortBy: false }),
    [getRowId]
  );
  const selection = useMemo(
    () => Object.fromEntries((selectedRowIds ?? []).map((id) => [id, true])),
    [selectedRowIds]
  );
  const isNavigatedRow = useMemo(() => {
    const navigatedIds = new Set(navigatedRowIds);
    return ({ id }: TableRow): boolean =>
      id === navigatedRowId || navigatedIds.has(id);
  }, [navigatedRowId, navigatedRowIds]);

  const handleRowSelect: AnalyticalTablePropTypes['onRowSelect'] = (event) =>
    onSelectionChange?.(
      Object.entries(event.detail.selectedRowIds)
        .filter(([, isSelected]) => isSelected)
        .map(([rowId]) => rowId)
    );

  return (
    <AnalyticalTable
      className={onRowClick ? styles.clickable : undefined}
      accessibleName={ariaLabel}
      header={header}
      columns={tableColumns}
      // The table is typed for records of any shape; Row is restored in
      // toTableColumn and in the row click handler below.
      data={rows as Array<Record<string, unknown>>}
      reactTableOptions={tableOptions}
      noDataText={emptyText}
      rowHeight={isCompact ? COMPACT_ROW_HEIGHT_PX : ROW_HEIGHT_PX}
      visibleRows={Math.max(
        MIN_VISIBLE_ROWS,
        Math.min(rows.length, maxVisibleRows)
      )}
      sortable
      selectionMode={onSelectionChange ? 'Multiple' : 'None'}
      selectedRowIds={selection}
      withNavigationHighlight={
        navigatedRowId !== undefined || navigatedRowIds !== undefined
      }
      markNavigatedRow={isNavigatedRow}
      onRowSelect={handleRowSelect}
      onRowClick={
        onRowClick && ((event) => onRowClick(event.detail.row.original as Row))
      }
    />
  );
};

function toTableColumn<Row>({
  id,
  header,
  getValue,
  renderCell,
  renderHeader,
  width,
  minWidth,
  align,
  isHighlighted,
  isSortable = true,
}: DataTableColumn<Row>): AnalyticalTableColumnDefinition {
  return {
    id,
    Header: renderHeader ?? header,
    // The table names a header with rendered content only from this text.
    ...(renderHeader && { headerLabel: header }),
    accessor: (row) => getValue(row as Row),
    ...(renderCell && {
      Cell: ({ row }) => renderCell(row.original as Row),
      // The table can name a cell for screen readers only from plain text.
      cellLabel: ({ cell }) => {
        const row = cell.row.original as Row;
        const content = renderCell(row);
        const text = typeof content === 'string' ? content : getValue(row);
        return `${text ?? ''} ${header}`.trim();
      },
    }),
    // An explicit `undefined` would replace the default sizes of the table.
    ...(width !== undefined && { width }),
    ...(minWidth !== undefined && { minWidth }),
    ...(align && { hAlign: TABLE_ALIGNMENT[align] }),
    ...(isHighlighted && {
      className: styles.highlighted,
      classNameHeader: styles.highlighted,
    }),
    disableSortBy: !isSortable,
    sortType: compareRows,
  };
}

function compareRows(
  first: SortableRow,
  second: SortableRow,
  columnId: string
): number {
  return compareValues(first.values[columnId], second.values[columnId]);
}
