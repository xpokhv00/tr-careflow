import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import { useState } from 'react';
import type { PacientDetail } from '../../../../api/pacient';
import type { CreateSerieRequest } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';
import styles from './PacientSerieCreateModal.module.css';

const NAME_ID = 'pacient-serie-create-name';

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
    <FormDialog
      title={t('NewSerie')}
      subtitle={pacient.fullName}
      submitText={t('Save')}
      isSubmitDisabled={trimmedName === ''}
      isSubmitting={isSaving}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {errorMessages && (
        <ErrorNotification title={t('SavingFailed')} messages={errorMessages} />
      )}
      {suggestedName === undefined && (
        <div role="status">
          <MessageStrip design="Information" hideCloseButton>
            {t('NameSuggestionFailed')}
          </MessageStrip>
        </div>
      )}
      <FlexBox direction="Column">
        <Label for={NAME_ID} required>
          {t('FieldSerieName')}
        </Label>
        <Input
          id={NAME_ID}
          className={styles.field}
          required
          placeholder={t('FieldSerieNamePlaceholder')}
          value={name}
          onInput={(event) => setName(event.target.value)}
        />
      </FlexBox>
      <DateField
        id="pacient-serie-create-ct-sim"
        labelText={t('FieldCtSimDatum')}
        value={ctSimDatum}
        onChange={setCtSimDatum}
      />
    </FormDialog>
  );
};
