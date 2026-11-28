import { getApiErrorMessages } from '../../../../api/apiError';
import {
  useAllUrychlovace,
  useSaveUrychlovac,
} from '../../../../api/codebooks';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { useCodebookEditor } from '../../hooks/useCodebookEditor';
import {
  toSaveEntryRequest,
  toUrychlovacEntry,
} from '../../utils/codebookEntry';
import { CodebookList } from './CodebookList';

export const UrychlovacListContainer: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const urychlovace = useAllUrychlovace();
  const saveUrychlovac = useSaveUrychlovac();
  const editor = useCodebookEditor(saveUrychlovac.reset);

  return (
    <CodebookList
      title={t('CodebookUrychlovace')}
      createLabel={t('NewUrychlovac')}
      editLabel={t('EditUrychlovac')}
      entries={urychlovace.data?.map(toUrychlovacEntry)}
      hasLoadError={urychlovace.isError}
      hasExternalId
      hasTechnikaFields={false}
      editor={editor}
      isSaving={saveUrychlovac.isPending}
      errorMessages={
        saveUrychlovac.isError
          ? getApiErrorMessages(saveUrychlovac.error)
          : undefined
      }
      onSave={(values) =>
        saveUrychlovac.mutate(toSaveEntryRequest(values, editor.entry?.id), {
          onSuccess: editor.close,
        })
      }
    />
  );
};
