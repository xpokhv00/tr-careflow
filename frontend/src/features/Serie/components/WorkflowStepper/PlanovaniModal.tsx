import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { useState } from 'react';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';
import {
  isValidTime,
  joinLocalDateTime,
  splitLocalDateTime,
} from '../../../../shared/utils/date';

const TIME_ID = 'serie-planovani-time';
const TIME_MAX_LENGTH = 5;

type PlanovaniModalProps = {
  serieName: string;
  heading: string;
  plannedAt: string | undefined;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (plannedAt: string) => void;
  onClose: () => void;
};

export const PlanovaniModal: React.FC<PlanovaniModalProps> = ({
  serieName,
  heading,
  plannedAt,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [values, setValues] = useState(() => splitLocalDateTime(plannedAt));
  const isTimeValid = isValidTime(values.time);
  const nextPlannedAt = isTimeValid ? joinLocalDateTime(values) : undefined;
  const isTimeRejected = values.time !== '' && !isTimeValid;

  return (
    <FormDialog
      title={heading}
      subtitle={serieName}
      submitText={t('Save')}
      size="small"
      isSubmitDisabled={nextPlannedAt === undefined}
      isSubmitting={isSaving}
      onSubmit={() => {
        if (nextPlannedAt !== undefined) {
          onSubmit(nextPlannedAt);
        }
      }}
      onClose={onClose}
    >
      <DateField
        id="serie-planovani-date"
        labelText={t('FieldDatumPlanovani')}
        value={values.date}
        onChange={(date) => setValues({ ...values, date })}
      />
      <FlexBox direction="Column">
        <Label for={TIME_ID}>{t('FieldCasPlanovani')}</Label>
        <Input
          id={TIME_ID}
          placeholder={t('TimePlaceholder')}
          maxlength={TIME_MAX_LENGTH}
          value={values.time}
          valueState={isTimeRejected ? 'Negative' : 'None'}
          valueStateMessage={
            isTimeRejected ? <span>{t('TimeInvalid')}</span> : undefined
          }
          onInput={(event) =>
            setValues({ ...values, time: event.target.value })
          }
        />
      </FlexBox>
      {errorMessages && (
        <ErrorNotification
          title={t('PlanovaniSaveFailed')}
          messages={errorMessages}
        />
      )}
    </FormDialog>
  );
};
