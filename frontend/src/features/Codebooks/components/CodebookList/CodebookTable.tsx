import { Add } from '@carbon/icons-react';
import {
  Button,
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
} from '@carbon/react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';
import type { CodebookEntry } from '../../utils/codebookEntry';
import { CodebookTableRow } from './CodebookTableRow';

const SORT_VALUE_WITHOUT_PLANNING_DAYS = -1;

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type CodebookTableProps = {
  title: string;
  createLabel: string;
  entries: Array<CodebookEntry>;
  hasExternalId: boolean;
  hasTechnikaFields: boolean;
  onCreate: () => void;
  onEdit: (entry: CodebookEntry) => void;
};

export const CodebookTable: React.FC<CodebookTableProps> = ({
  title,
  createLabel,
  entries,
  hasExternalId,
  hasTechnikaFields,
  onCreate,
  onEdit,
}) => {
  const { t, i18n } = useCodebooksTranslation();
  const entriesById = new Map(
    entries.map((entry) => [String(entry.id), entry])
  );
  const technikaHeaders = [
    { key: 'planningDays', header: t('ColumnPlanningDays') },
    { key: 'requiresVerification', header: t('ColumnVerification') },
  ];
  const externalIdHeaders = [
    { key: 'externalId', header: t('ColumnExternalId') },
  ];
  const headers = [
    { key: 'name', header: t('ColumnName') },
    ...(hasExternalId ? externalIdHeaders : []),
    { key: 'note', header: t('ColumnNote') },
    ...(hasTechnikaFields ? technikaHeaders : []),
    { key: 'aktivni', header: t('ColumnStav') },
    { key: 'actions', header: t('ColumnActions'), isSortable: false },
  ];

  return (
    <DataTable
      rows={entries.map(toSortableRow)}
      headers={headers}
      locale={i18n.language}
      isSortable
    >
      {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
        <TableContainer
          title={title}
          description={t('RecordsWithCount', { count: entries.length })}
        >
          <TableToolbar aria-label={t('CodebookToolbar')}>
            <TableToolbarContent>
              <Button renderIcon={Add} onClick={onCreate}>
                {createLabel}
              </Button>
            </TableToolbarContent>
          </TableToolbar>
          <Table {...getTableProps()} aria-label={title}>
            <TableHead>
              <TableRow>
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
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={headers.length}>
                    {t('NoEntries')}
                  </TableCell>
                </TableRow>
              )}
              {rows.map(({ id }) => {
                const entry = entriesById.get(id);
                return (
                  entry && (
                    <CodebookTableRow
                      key={id}
                      entry={entry}
                      hasExternalId={hasExternalId}
                      hasTechnikaFields={hasTechnikaFields}
                      onEdit={onEdit}
                    />
                  )
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </DataTable>
  );
};

function toSortableRow(entry: CodebookEntry): SortableRow {
  return {
    id: String(entry.id),
    name: entry.name,
    externalId: entry.externalID ?? '',
    note: entry.note ?? '',
    planningDays: entry.planningDays ?? SORT_VALUE_WITHOUT_PLANNING_DAYS,
    requiresVerification: Number(entry.requiresVerification ?? false),
    aktivni: Number(entry.aktivni),
  };
}
