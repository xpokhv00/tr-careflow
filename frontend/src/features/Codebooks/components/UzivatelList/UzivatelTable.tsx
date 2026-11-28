import { useMemo } from 'react';
import type { Uzivatel } from '../../../../api/codebooks';
import type { UzivatelRole } from '../../../../api/session';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { TableToolbar } from '../../../../shared/components/TableToolbar/TableToolbar';
import { EntryStatus } from '../EntryStatus/EntryStatus';

type UzivatelTableProps = {
  uzivatele: Array<Uzivatel>;
};

export const UzivatelTable: React.FC<UzivatelTableProps> = ({ uzivatele }) => {
  const { t } = useCodebooksTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<Uzivatel>>>(() => {
    const localizeRole = (role: UzivatelRole): string => {
      switch (role) {
        case 'Lekar':
          return t('RoleLekar');
        case 'Fyzik':
          return t('RoleFyzik');
      }
    };

    return [
      {
        id: 'fullName',
        header: t('ColumnUzivatel'),
        getValue: (uzivatel) => uzivatel.fullName,
        minWidth: 200,
      },
      {
        id: 'role',
        header: t('ColumnRole'),
        getValue: (uzivatel) => localizeRole(uzivatel.role),
        minWidth: 150,
      },
      {
        id: 'aktivni',
        header: t('ColumnStav'),
        getValue: (uzivatel) =>
          uzivatel.aktivni ? t('EntryActive') : t('EntryInactive'),
        renderCell: (uzivatel) => <EntryStatus isActive={uzivatel.aktivni} />,
        width: 110,
      },
    ];
  }, [t]);

  return (
    <>
      <TableToolbar
        title={t('RecordsWithCount', { count: uzivatele.length })}
      />
      <DataTable
        ariaLabel={t('CodebookUzivatele')}
        columns={columns}
        rows={uzivatele}
        getRowId={getUzivatelId}
        emptyText={t('NoEntries')}
      />
    </>
  );
};

function getUzivatelId({ uzivatelID }: Uzivatel): string {
  return String(uzivatelID);
}
