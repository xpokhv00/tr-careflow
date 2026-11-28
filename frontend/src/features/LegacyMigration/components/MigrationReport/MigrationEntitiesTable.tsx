import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Title } from '@ui5/webcomponents-react/Title';
import { useMemo } from 'react';
import type { LegacyEntitySummary } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { SPACE } from '../../../../shared/utils/space';
import { localizeEntities } from '../../utils/localizeLegacyMigration';
import { toEntityRows } from '../../utils/migrationReport';
import type { EntityRow } from '../../utils/migrationReport';

const NAME_COLUMN_MIN_WIDTH_PX = 140;
const COUNT_COLUMN_MIN_WIDTH_PX = 112;

type MigrationEntitiesTableProps = {
  entities: Array<LegacyEntitySummary>;
};

type CounterName = 'read' | 'created' | 'updated' | 'unchanged' | 'skipped';

export const MigrationEntitiesTable: React.FC<MigrationEntitiesTableProps> = ({
  entities,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const title = t('EntitiesTitle');
  // DataTable needs the same `rows` and `columns` arrays on every render.
  const rows = useMemo(() => toEntityRows(entities), [entities]);
  const columns = useMemo<Array<DataTableColumn<EntityRow>>>(() => {
    const getName = ({ entity }: EntityRow): string =>
      entity ? localizeEntities(entity) : t('Total');
    const emphasizeTotal = (
      { entity }: EntityRow,
      value: string | number
    ): React.ReactNode => (entity ? value : <strong>{value}</strong>);
    const toCounterColumn = (
      counter: CounterName,
      header: string
    ): DataTableColumn<EntityRow> => ({
      id: counter,
      header,
      getValue: (row) => row[counter],
      renderCell: (row) => emphasizeTotal(row, row[counter]),
      minWidth: COUNT_COLUMN_MIN_WIDTH_PX,
      align: 'end',
      isSortable: false,
    });

    return [
      {
        id: 'entity',
        header: t('ColumnEntity'),
        getValue: getName,
        renderCell: (row) => emphasizeTotal(row, getName(row)),
        minWidth: NAME_COLUMN_MIN_WIDTH_PX,
        isSortable: false,
      },
      toCounterColumn('read', t('ColumnRead')),
      toCounterColumn('created', t('ColumnCreated')),
      toCounterColumn('updated', t('ColumnUpdated')),
      toCounterColumn('unchanged', t('ColumnUnchanged')),
      toCounterColumn('skipped', t('ColumnSkipped')),
    ];
  }, [t]);

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <Title level="H4" size="H6">
        {title}
      </Title>
      <DataTable
        ariaLabel={title}
        columns={columns}
        rows={rows}
        getRowId={getEntityRowId}
        emptyText={t('NoRecords')}
        maxVisibleRows={rows.length}
      />
    </FlexBox>
  );
};

function getEntityRowId({ id }: EntityRow): string {
  return id;
}
