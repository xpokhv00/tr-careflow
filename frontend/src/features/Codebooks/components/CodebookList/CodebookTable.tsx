import addIcon from '@ui5/webcomponents-icons/dist/add.js';
import editIcon from '@ui5/webcomponents-icons/dist/edit.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { useMemo } from 'react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { TableToolbar } from '../../../../shared/components/TableToolbar/TableToolbar';
import { useStableCallback } from '../../../../shared/hooks/useStableCallback';
import { getEntryLabel } from '../../utils/codebookEntry';
import type { CodebookEntry } from '../../utils/codebookEntry';
import { EntryStatus } from '../EntryStatus/EntryStatus';

type CodebookTableProps = {
  title: string;
  createLabel: string;
  entries: Array<CodebookEntry>;
  hasExternalId: boolean;
  hasTechnikaFields: boolean;
  onCreate: () => void;
  onEdit: (entry: CodebookEntry) => void;
};

type EntryColumn = DataTableColumn<CodebookEntry>;

export const CodebookTable: React.FC<CodebookTableProps> = ({
  title,
  createLabel,
  entries,
  hasExternalId,
  hasTechnikaFields,
  onCreate,
  onEdit,
}) => {
  const { t } = useCodebooksTranslation();
  // DataTable needs the same `columns` array on every render, while the
  // container passes a new handler on each of them.
  const edit = useStableCallback(onEdit);
  const columns = useMemo<Array<EntryColumn>>(() => {
    const externalIdColumns: Array<EntryColumn> = [
      {
        id: 'externalId',
        header: t('ColumnExternalId'),
        getValue: (entry) => entry.externalID,
        renderCell: (entry) => entry.externalID ?? t('NoValue'),
        minWidth: 150,
      },
    ];
    const technikaColumns: Array<EntryColumn> = [
      {
        id: 'planningDays',
        header: t('ColumnPlanningDays'),
        getValue: (entry) => entry.planningDays,
        renderCell: (entry) => entry.planningDays ?? t('NoValue'),
        width: 130,
      },
      {
        id: 'requiresVerification',
        header: t('ColumnVerification'),
        getValue: (entry) => (entry.requiresVerification ? t('Yes') : t('No')),
        width: 110,
      },
    ];

    return [
      {
        id: 'name',
        header: t('ColumnName'),
        getValue: (entry) => entry.name,
        minWidth: 150,
      },
      ...(hasExternalId ? externalIdColumns : []),
      {
        id: 'note',
        header: t('ColumnNote'),
        getValue: (entry) => entry.note,
        renderCell: (entry) => entry.note ?? t('NoValue'),
        minWidth: 160,
      },
      ...(hasTechnikaFields ? technikaColumns : []),
      {
        id: 'aktivni',
        header: t('ColumnStav'),
        getValue: (entry) =>
          entry.aktivni ? t('EntryActive') : t('EntryInactive'),
        renderCell: (entry) => <EntryStatus isActive={entry.aktivni} />,
        width: 110,
      },
      {
        id: 'actions',
        header: t('ColumnActions'),
        getValue: () => undefined,
        renderCell: (entry) => (
          <Button
            design="Transparent"
            icon={editIcon}
            accessibleName={t('EditEntryNamed', { name: getEntryLabel(entry) })}
            onClick={() => edit(entry)}
          >
            {t('Edit')}
          </Button>
        ),
        width: 110,
        isSortable: false,
      },
    ];
  }, [t, hasExternalId, hasTechnikaFields, edit]);

  return (
    <>
      <TableToolbar title={t('RecordsWithCount', { count: entries.length })}>
        <Button design="Emphasized" icon={addIcon} onClick={onCreate}>
          {createLabel}
        </Button>
      </TableToolbar>
      <DataTable
        ariaLabel={title}
        columns={columns}
        rows={entries}
        getRowId={getEntryId}
        emptyText={t('NoEntries')}
      />
    </>
  );
};

function getEntryId({ id }: CodebookEntry): string {
  return String(id);
}
