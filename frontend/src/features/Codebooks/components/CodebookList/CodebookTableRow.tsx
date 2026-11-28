import { Edit } from '@carbon/icons-react';
import { IconButton, TableCell, TableRow, Tag } from '@carbon/react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import type { CodebookEntry } from '../../utils/codebookEntry';

type CodebookTableRowProps = {
  entry: CodebookEntry;
  hasTechnikaFields: boolean;
  onEdit: (entry: CodebookEntry) => void;
};

export const CodebookTableRow: React.FC<CodebookTableRowProps> = ({
  entry,
  hasTechnikaFields,
  onEdit,
}) => {
  const { t } = useCodebooksTranslation();

  return (
    <TableRow>
      <TableCell>{entry.name}</TableCell>
      <TableCell>{entry.note ?? t('NoValue')}</TableCell>
      {hasTechnikaFields && (
        <>
          <TableCell>{entry.planningDays ?? t('NoValue')}</TableCell>
          <TableCell>
            {entry.requiresVerification ? t('Yes') : t('No')}
          </TableCell>
        </>
      )}
      <TableCell>
        {entry.aktivni ? (
          <Tag type="green">{t('EntryActive')}</Tag>
        ) : (
          <Tag type="gray">{t('EntryInactive')}</Tag>
        )}
      </TableCell>
      <TableCell>
        <IconButton
          kind="ghost"
          size="sm"
          align="left"
          label={t('EditEntryNamed', { name: entry.name })}
          onClick={() => onEdit(entry)}
        >
          <Edit />
        </IconButton>
      </TableCell>
    </TableRow>
  );
};
