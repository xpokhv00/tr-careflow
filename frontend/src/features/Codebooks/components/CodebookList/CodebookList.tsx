import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import type { CodebookEditor } from '../../hooks/useCodebookEditor';
import type {
  CodebookEntry,
  CodebookFormValues,
} from '../../utils/codebookEntry';
import { CodebookEntryModal } from '../CodebookEntryModal/CodebookEntryModal';
import styles from './CodebookList.module.css';
import { CodebookTable } from './CodebookTable';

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
    return (
      <div className={styles.message}>
        <ErrorNotification title={t('CodebookLoadingFailed')} />
      </div>
    );
  }
  if (!entries) {
    return <LoadingIndicator />;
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
