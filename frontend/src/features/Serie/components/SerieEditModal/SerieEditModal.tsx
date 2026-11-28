import { FormGroup, Modal, Stack, TextArea, TextInput } from '@carbon/react';
import { useState } from 'react';
import type { Uzivatel } from '../../../../api/codebooks';
import type { SerieDetail, UpdateSerieRequest } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import {
  isSerieFormValid,
  toSerieFormValues,
  toUpdateSerieRequest,
} from '../../utils/serieForm';
import { WorkflowStepFields } from './WorkflowStepFields';

const NOTE_ROWS = 4;

type SerieEditModalProps = {
  serie: SerieDetail;
  fyzici: Array<Uzivatel>;
  lekari: Array<Uzivatel>;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (request: UpdateSerieRequest) => void;
  onClose: () => void;
};

export const SerieEditModal: React.FC<SerieEditModalProps> = ({
  serie,
  fyzici,
  lekari,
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
      size="md"
      hasScrollingContent
      aria-label={t('EditSerie')}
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
      <Stack gap={7}>
        <FormGroup legendText={t('SectionBasicInfo')}>
          <Stack gap={5}>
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
            <DateField
              id="serie-edit-zahajeni"
              labelText={t('FieldDatumZahajeni')}
              value={values.zahajeniDatum}
              onChange={(zahajeniDatum) =>
                setValues({ ...values, zahajeniDatum })
              }
            />
            <DateField
              id="serie-edit-zakresleni"
              labelText={t('FieldDatumZakresleni')}
              value={values.zakresleniDatum}
              onChange={(zakresleniDatum) =>
                setValues({ ...values, zakresleniDatum })
              }
            />
          </Stack>
        </FormGroup>
        <WorkflowStepFields
          id="serie-edit-stazeni"
          legendText={t('SectionStazeni')}
          userLabelText={t('FieldFyzik')}
          dateLabelText={t('FieldDatumStazeni')}
          timeLabelText={t('FieldCasStazeni')}
          users={fyzici}
          values={values.stazeni}
          onChange={(stazeni) => setValues({ ...values, stazeni })}
        />
        <WorkflowStepFields
          id="serie-edit-konturace"
          legendText={t('SectionKonturace')}
          userLabelText={t('FieldLekar')}
          dateLabelText={t('FieldDatumKonturace')}
          timeLabelText={t('FieldCasKonturace')}
          users={lekari}
          values={values.konturace}
          onChange={(konturace) => setValues({ ...values, konturace })}
        />
        <WorkflowStepFields
          id="serie-edit-planovani"
          legendText={t('SectionPlanovani')}
          userLabelText={t('FieldFyzik')}
          dateLabelText={t('FieldDatumPlanovani')}
          timeLabelText={t('FieldCasPlanovani')}
          users={fyzici}
          values={values.planovani}
          onChange={(planovani) => setValues({ ...values, planovani })}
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
