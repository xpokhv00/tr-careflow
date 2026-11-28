import { InlineNotification, Modal, Stack, TextInput } from '@carbon/react';
import { useState } from 'react';
import type { PacientDetail } from '../../../../api/pacient';
import type { CreateSerieRequest } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';

type PacientSerieCreateModalProps = {
  pacient: Pick<PacientDetail, 'pacientID' | 'fullName'>;
  suggestedName: string | undefined;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (request: CreateSerieRequest) => void;
  onClose: () => void;
};

export const PacientSerieCreateModal: React.FC<
  PacientSerieCreateModalProps
> = ({
  pacient,
  suggestedName,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = usePacientTranslation();
  const [name, setName] = useState(suggestedName ?? '');
  const [ctSimDatum, setCtSimDatum] = useState<string>();
  const trimmedName = name.trim();

  const handleSubmit = (): void => {
    if (trimmedName !== '') {
      onSubmit({
        pacientId: pacient.pacientID,
        name: trimmedName,
        ctSimDatum: ctSimDatum ?? null,
      });
    }
  };

  return (
    <Modal
      open
      size="sm"
      modalLabel={pacient.fullName}
      modalHeading={t('NewSerie')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={trimmedName === ''}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <TextInput
          id="pacient-serie-create-name"
          labelText={t('FieldSerieName')}
          placeholder={t('FieldSerieNamePlaceholder')}
          value={name}
          onChange={(event) => setName(event.target.value)}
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
        <DateField
          id="pacient-serie-create-ct-sim"
          labelText={t('FieldCtSimDatum')}
          value={ctSimDatum}
          onChange={setCtSimDatum}
        />
        {errorMessages && (
          <ErrorNotification
            title={t('SavingFailed')}
            messages={errorMessages}
          />
        )}
      </Stack>
    </Modal>
  );
};
