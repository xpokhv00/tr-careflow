import {
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import type { UzivatelRole } from '../../../../api/session';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { translateSortDescription } from '../../../../shared/utils/carbonTranslations';

type SortableRow = {
  id: string;
  [column: string]: string | number;
};

type UzivatelTableProps = {
  uzivatele: Array<Uzivatel>;
};

export const UzivatelTable: React.FC<UzivatelTableProps> = ({ uzivatele }) => {
  const { t, i18n } = useCodebooksTranslation();
  const uzivateleById = new Map(
    uzivatele.map((uzivatel) => [String(uzivatel.uzivatelID), uzivatel])
  );
  const headers = [
    { key: 'fullName', header: t('ColumnUzivatel') },
    { key: 'role', header: t('ColumnRole') },
    { key: 'aktivni', header: t('ColumnStav') },
  ];

  const localizeRole = (role: UzivatelRole): string => {
    switch (role) {
      case 'Lekar':
        return t('RoleLekar');
      case 'Fyzik':
        return t('RoleFyzik');
    }
  };

  return (
    <DataTable
      rows={uzivatele.map((uzivatel) => ({
        ...toSortableRow(uzivatel),
        role: localizeRole(uzivatel.role),
      }))}
      headers={headers}
      locale={i18n.language}
      isSortable
    >
      {({ rows, headers: tableHeaders, getHeaderProps, getTableProps }) => (
        <TableContainer
          title={t('CodebookUzivatele')}
          description={t('RecordsWithCount', { count: uzivatele.length })}
        >
          <Table {...getTableProps()} aria-label={t('CodebookUzivatele')}>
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
                const uzivatel = uzivateleById.get(id);
                return (
                  uzivatel && (
                    <TableRow key={id}>
                      <TableCell>{uzivatel.fullName}</TableCell>
                      <TableCell>{localizeRole(uzivatel.role)}</TableCell>
                      <TableCell>
                        {uzivatel.aktivni ? (
                          <Tag type="green">{t('EntryActive')}</Tag>
                        ) : (
                          <Tag type="gray">{t('EntryInactive')}</Tag>
                        )}
                      </TableCell>
                    </TableRow>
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

function toSortableRow(uzivatel: Uzivatel): SortableRow {
  return {
    id: String(uzivatel.uzivatelID),
    fullName: uzivatel.fullName,
    aktivni: Number(uzivatel.aktivni),
  };
}
