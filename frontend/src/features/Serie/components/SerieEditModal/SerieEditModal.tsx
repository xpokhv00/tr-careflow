import { Modal, Stack, TextArea, TextInput } from '@carbon/react';
import { useState } from 'react';
import type { SerieDetail, UpdateSerieRequest } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import {
  isSerieFormValid,
  toSerieFormValues,
  toUpdateSerieRequest,
} from '../../utils/serieForm';

const NOTE_ROWS = 4;

type SerieEditModalProps = {
  serie: SerieDetail;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (request: UpdateSerieRequest) => void;
  onClose: () => void;
};

export const SerieEditModal: React.FC<SerieEditModalProps> = ({
  serie,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [values, setValues] = useState(() => toSerieFormValues(serie));

  return (
    <Modal
      open
      size="sm"
      modalHeading={t('EditSerie')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={!isSerieFormValid(values)}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={() => onSubmit(toUpdateSerieRequest(values))}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <TextInput
          id="serie-edit-name"
          labelText={t('FieldName')}
          value={values.name}
          onChange={(event) =>
            setValues({ ...values, name: event.target.value })
          }
        />
        <DateField
          id="serie-edit-ct-sim"
          labelText={t('FieldCtSimDatum')}
          value={values.ctSimDatum}
          onChange={(ctSimDatum) => setValues({ ...values, ctSimDatum })}
        />
        <TextArea
          id="serie-edit-note"
          labelText={t('FieldNote')}
          rows={NOTE_ROWS}
          value={values.note}
          onChange={(event) =>
            setValues({ ...values, note: event.target.value })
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
