import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { TextArea } from '@ui5/webcomponents-react/TextArea';
import { useState } from 'react';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';

const NOTE_ROWS = 8;

type KurzNoteModalProps = {
  kurz: Kurz;
  isSaving: boolean;
  hasError: boolean;
  onSave: (note: string) => void;
  onClose: () => void;
};

export const KurzNoteModal: React.FC<KurzNoteModalProps> = ({
  kurz,
  isSaving,
  hasError,
  onSave,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const savedNote = kurz.note ?? '';
  const [note, setNote] = useState(savedNote);
  const noteId = `kurz-${kurz.kurzID}-note`;

  return (
    <FormDialog
      title={t('KurzNoteTitle')}
      subtitle={kurz.name}
      submitText={t('Save')}
      size="large"
      isSubmitDisabled={note === savedNote}
      isSubmitting={isSaving}
      onSubmit={() => onSave(note)}
      onClose={onClose}
    >
      <FlexBox direction="Column">
        <Label for={noteId}>{t('FieldNote')}</Label>
        <TextArea
          id={noteId}
          rows={NOTE_ROWS}
          readonly={isSaving}
          value={note}
          onInput={(event) => setNote(event.target.value)}
        />
      </FlexBox>
      {hasError && <ErrorNotification title={t('KurzNoteSaveFailed')} />}
    </FormDialog>
  );
};
