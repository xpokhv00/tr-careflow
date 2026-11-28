import { Edit } from '@carbon/icons-react';
import { IconButton, TableCell, TableRow, Tag } from '@carbon/react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { getEntryLabel } from '../../utils/codebookEntry';
import type { CodebookEntry } from '../../utils/codebookEntry';

type CodebookTableRowProps = {
  entry: CodebookEntry;
  hasExternalId: boolean;
  hasTechnikaFields: boolean;
  onEdit: (entry: CodebookEntry) => void;
};

export const CodebookTableRow: React.FC<CodebookTableRowProps> = ({
  entry,
  hasExternalId,
  hasTechnikaFields,
  onEdit,
}) => {
  const { t } = useCodebooksTranslation();

  return (
    <TableRow>
      <TableCell>{entry.name}</TableCell>
      {hasExternalId && (
        <TableCell>{entry.externalID ?? t('NoValue')}</TableCell>
      )}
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
          label={t('EditEntryNamed', { name: getEntryLabel(entry) })}
          onClick={() => onEdit(entry)}
        >
          <Edit />
        </IconButton>
      </TableCell>
    </TableRow>
  );
};
