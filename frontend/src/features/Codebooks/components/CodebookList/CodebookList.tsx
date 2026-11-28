import { DataTableSkeleton } from '@carbon/react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import type { CodebookEditor } from '../../hooks/useCodebookEditor';
import type {
  CodebookEntry,
  CodebookFormValues,
} from '../../utils/codebookEntry';
import { CodebookEntryModal } from '../CodebookEntryModal/CodebookEntryModal';
import { CodebookTable } from './CodebookTable';

const SKELETON_COLUMN_COUNT = 4;

type CodebookListProps = {
  title: string;
  createLabel: string;
  editLabel: string;
  entries: Array<CodebookEntry> | undefined;
  hasLoadError: boolean;
  hasExternalId: boolean;
  hasTechnikaFields: boolean;
  editor: CodebookEditor;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSave: (values: CodebookFormValues) => void;
};

export const CodebookList: React.FC<CodebookListProps> = ({
  title,
  createLabel,
  editLabel,
  entries,
  hasLoadError,
  hasExternalId,
  hasTechnikaFields,
  editor,
  isSaving,
  errorMessages,
  onSave,
}) => {
  const { t } = useCodebooksTranslation();

  if (hasLoadError) {
    return <ErrorNotification title={t('CodebookLoadingFailed')} />;
  }
  if (!entries) {
    return (
      <DataTableSkeleton
        aria-label={t('Loading')}
        columnCount={SKELETON_COLUMN_COUNT}
        showHeader={false}
        showToolbar={false}
      />
    );
  }

  return (
    <>
      <CodebookTable
        title={title}
        createLabel={createLabel}
        entries={entries}
        hasExternalId={hasExternalId}
        hasTechnikaFields={hasTechnikaFields}
        onCreate={editor.create}
        onEdit={editor.edit}
      />
      {editor.isOpen && (
        <CodebookEntryModal
          heading={editor.entry ? editLabel : createLabel}
          entry={editor.entry}
          hasTechnikaFields={hasTechnikaFields}
          isSaving={isSaving}
          errorMessages={errorMessages}
          onSubmit={onSave}
          onClose={editor.close}
        />
      )}
    </>
  );
};
