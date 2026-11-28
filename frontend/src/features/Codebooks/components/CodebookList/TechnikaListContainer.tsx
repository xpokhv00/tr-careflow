import { getApiErrorMessages } from '../../../../api/apiError';
import { useSaveTechnika, useTechniky } from '../../../../api/codebooks';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { useCodebookEditor } from '../../hooks/useCodebookEditor';
import {
  toSaveTechnikaRequest,
  toTechnikaEntry,
} from '../../utils/codebookEntry';
import { CodebookList } from './CodebookList';

export const TechnikaListContainer: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const techniky = useTechniky();
  const saveTechnika = useSaveTechnika();
  const editor = useCodebookEditor(saveTechnika.reset);

  return (
    <CodebookList
      title={t('CodebookTechniky')}
      createLabel={t('NewTechnika')}
      editLabel={t('EditTechnika')}
      entries={techniky.data?.map(toTechnikaEntry)}
      hasLoadError={techniky.isError}
      hasExternalId={false}
      hasTechnikaFields
      editor={editor}
      isSaving={saveTechnika.isPending}
      errorMessages={
        saveTechnika.isError
          ? getApiErrorMessages(saveTechnika.error)
          : undefined
      }
      onSave={(values) =>
        saveTechnika.mutate(toSaveTechnikaRequest(values, editor.entry?.id), {
          onSuccess: editor.close,
        })
      }
    />
  );
};
