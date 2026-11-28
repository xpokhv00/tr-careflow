import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { Text } from '@ui5/webcomponents-react/Text';
import { useState } from 'react';
import type { CreatePacientRequest } from '../../../../api/pacient';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';
import {
  EMPTY_PACIENT_FORM,
  isPacientFormValid,
  isRodneCisloValid,
  toCreatePacientRequest,
} from '../../utils/pacientForm';
import type { PacientFormValues } from '../../utils/pacientForm';
import styles from './PacientCreateModal.module.css';

const RODNE_CISLO_ID = 'pacient-create-rodne-cislo';
const LAST_NAME_ID = 'pacient-create-last-name';
const FIRST_NAME_ID = 'pacient-create-first-name';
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
    <FormDialog
      title={t('NewPacient')}
      submitText={t('Save')}
      isSubmitDisabled={!isPacientFormValid(values)}
      isSubmitting={isSaving}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {errorMessages && (
        <ErrorNotification title={t('SavingFailed')} messages={errorMessages} />
      )}
      <FlexBox direction="Column">
        <Label for={RODNE_CISLO_ID} required>
          {t('FieldRodneCislo')}
        </Label>
        <Input
          id={RODNE_CISLO_ID}
          className={styles.field}
          required
          value={values.rodneCislo}
          valueState={isRodneCisloInvalid ? 'Negative' : 'None'}
          valueStateMessage={<span>{t('RodneCisloInvalid')}</span>}
          onInput={(event) =>
            setValues({ ...values, rodneCislo: event.target.value })
          }
        />
        <Text>{t('FieldRodneCisloHelper')}</Text>
      </FlexBox>
      <FlexBox direction="Column">
        <Label for={LAST_NAME_ID} required>
          {t('FieldLastName')}
        </Label>
        <Input
          id={LAST_NAME_ID}
          className={styles.field}
          required
          maxlength={NAME_MAX_LENGTH}
          value={values.lastName}
          onInput={(event) =>
            setValues({ ...values, lastName: event.target.value })
          }
        />
      </FlexBox>
      <FlexBox direction="Column">
        <Label for={FIRST_NAME_ID} required>
          {t('FieldFirstName')}
        </Label>
        <Input
          id={FIRST_NAME_ID}
          className={styles.field}
          required
          maxlength={NAME_MAX_LENGTH}
          value={values.firstName}
          onInput={(event) =>
            setValues({ ...values, firstName: event.target.value })
          }
        />
      </FlexBox>
    </FormDialog>
  );
};
