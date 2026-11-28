import { getApiErrorMessages } from '../../../../api/apiError';
import { useLokality, useSaveLokalita } from '../../../../api/codebooks';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { useCodebookEditor } from '../../hooks/useCodebookEditor';
import { toLokalitaEntry, toSaveEntryRequest } from '../../utils/codebookEntry';
import { CodebookList } from './CodebookList';

export const LokalitaListContainer: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const lokality = useLokality();
  const saveLokalita = useSaveLokalita();
  const editor = useCodebookEditor(saveLokalita.reset);

  return (
    <CodebookList
      title={t('CodebookLokality')}
      createLabel={t('NewLokalita')}
      editLabel={t('EditLokalita')}
      entries={lokality.data?.map(toLokalitaEntry)}
      hasLoadError={lokality.isError}
      hasExternalId={false}
      hasTechnikaFields={false}
      editor={editor}
      isSaving={saveLokalita.isPending}
      errorMessages={
        saveLokalita.isError
          ? getApiErrorMessages(saveLokalita.error)
          : undefined
      }
      onSave={(values) =>
        saveLokalita.mutate(toSaveEntryRequest(values, editor.entry?.id), {
          onSuccess: editor.close,
        })
      }
    />
  );
};
