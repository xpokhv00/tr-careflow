import { InlineNotification, Modal, Stack, TextInput } from '@carbon/react';
import { useState } from 'react';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';

type KurzCreateModalProps = {
  serieName: string;
  suggestedName: string | undefined;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

export const KurzCreateModal: React.FC<KurzCreateModalProps> = ({
  serieName,
  suggestedName,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [name, setName] = useState(suggestedName ?? '');
  const trimmedName = name.trim();

  return (
    <Modal
      open
      size="sm"
      modalLabel={serieName}
      modalHeading={t('NewKurz')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={trimmedName === ''}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={() => trimmedName !== '' && onSubmit(trimmedName)}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <TextInput
          id="kurz-create-name"
          labelText={t('FieldKurzName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          data-modal-primary-focus
        />
        {suggestedName === undefined && (
          <InlineNotification
            kind="info"
            role="status"
            lowContrast
            hideCloseButton
            title={t('NameSuggestionFailed')}
            statusIconDescription={t('InformationIconDescription')}
          />
        )}
        {errorMessages && (
          <ErrorNotification
            title={t('KurzCreateFailed')}
            messages={errorMessages}
          />
        )}
      </Stack>
    </Modal>
  );
};
