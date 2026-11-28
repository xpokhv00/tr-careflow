import { Modal, Stack, TextInput } from '@carbon/react';
import { useState } from 'react';
import type { CreatePacientRequest } from '../../../../api/pacient';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import {
  EMPTY_PACIENT_FORM,
  isPacientFormValid,
  isRodneCisloValid,
  toCreatePacientRequest,
} from '../../utils/pacientForm';
import type { PacientFormValues } from '../../utils/pacientForm';

const NAME_MAX_LENGTH = 100;

type PacientCreateModalProps = {
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (request: CreatePacientRequest) => void;
  onClose: () => void;
};

export const PacientCreateModal: React.FC<PacientCreateModalProps> = ({
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = usePacientTranslation();
  const [values, setValues] = useState<PacientFormValues>(EMPTY_PACIENT_FORM);
  const isRodneCisloInvalid =
    values.rodneCislo !== '' && !isRodneCisloValid(values.rodneCislo);

  const handleSubmit = (): void => {
    if (isPacientFormValid(values)) {
      onSubmit(toCreatePacientRequest(values));
    }
  };

  return (
    <Modal
      open
      size="sm"
      modalHeading={t('NewPacient')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={!isPacientFormValid(values)}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <TextInput
          id="pacient-create-rodne-cislo"
          labelText={t('FieldRodneCislo')}
          helperText={t('FieldRodneCisloHelper')}
          value={values.rodneCislo}
          invalid={isRodneCisloInvalid}
          invalidText={t('RodneCisloInvalid')}
          onChange={(event) =>
            setValues({ ...values, rodneCislo: event.target.value })
          }
        />
        <TextInput
          id="pacient-create-last-name"
          labelText={t('FieldLastName')}
          maxLength={NAME_MAX_LENGTH}
          value={values.lastName}
          onChange={(event) =>
            setValues({ ...values, lastName: event.target.value })
          }
        />
        <TextInput
          id="pacient-create-first-name"
          labelText={t('FieldFirstName')}
          maxLength={NAME_MAX_LENGTH}
          value={values.firstName}
          onChange={(event) =>
            setValues({ ...values, firstName: event.target.value })
          }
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
