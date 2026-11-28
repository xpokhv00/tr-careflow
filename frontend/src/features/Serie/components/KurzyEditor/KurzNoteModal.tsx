import { Modal, Stack, TextArea } from '@carbon/react';
import { useState } from 'react';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';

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

  return (
    <Modal
      open
      size="sm"
      modalLabel={kurz.name}
      modalHeading={t('KurzNoteTitle')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={note === savedNote}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={() => onSave(note)}
      onRequestClose={onClose}
    >
      <Stack gap={5}>
        <TextArea
          id={`kurz-${kurz.kurzID}-note`}
          labelText={t('FieldNote')}
          rows={NOTE_ROWS}
          readOnly={isSaving}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          data-modal-primary-focus
        />
        {hasError && <ErrorNotification title={t('KurzNoteSaveFailed')} />}
      </Stack>
    </Modal>
  );
};
