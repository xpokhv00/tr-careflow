import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { TextArea } from '@ui5/webcomponents-react/TextArea';
import { Title } from '@ui5/webcomponents-react/Title';
import { useState } from 'react';
import type { SerieDetail, UpdateSerieRequest } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';
import {
  isSerieFormValid,
  toSerieFormValues,
  toUpdateSerieRequest,
} from '../../utils/serieForm';

const NAME_ID = 'serie-edit-name';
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
    <FormDialog
      title={t('EditSerie')}
      submitText={t('Save')}
      size="large"
      isSubmitDisabled={!isSerieFormValid(values)}
      isSubmitting={isSaving}
      onSubmit={() => onSubmit(toUpdateSerieRequest(values))}
      onClose={onClose}
    >
      <Title level="H2" size="H6">
        {t('SectionBasicInfo')}
      </Title>
      <FlexBox direction="Column">
        <Label for={NAME_ID} required>
          {t('FieldName')}
        </Label>
        <Input
          id={NAME_ID}
          value={values.name}
          onInput={(event) =>
            setValues({ ...values, name: event.target.value })
          }
        />
      </FlexBox>
      <DateField
        id="serie-edit-ct-sim"
        labelText={t('FieldCtSimDatum')}
        value={values.ctSimDatum}
        onChange={(ctSimDatum) => setValues({ ...values, ctSimDatum })}
      />
      <Title level="H2" size="H6">
        {t('SectionNote')}
      </Title>
      <TextArea
        accessibleName={t('FieldNote')}
        rows={NOTE_ROWS}
        value={values.note}
        onInput={(event) => setValues({ ...values, note: event.target.value })}
      />
      {errorMessages && (
        <ErrorNotification title={t('SavingFailed')} messages={errorMessages} />
      )}
    </FormDialog>
  );
};
