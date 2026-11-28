import { Modal, Stack, TimePicker } from '@carbon/react';
import { useState } from 'react';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import {
  isValidTime,
  joinLocalDateTime,
  splitLocalDateTime,
} from '../../../../shared/utils/date';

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

  return (
    <Modal
      open
      size="sm"
      modalLabel={serieName}
      modalHeading={heading}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={nextPlannedAt === undefined}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={() => nextPlannedAt && onSubmit(nextPlannedAt)}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <Stack orientation="horizontal" gap={5}>
          <DateField
            id="serie-planovani-date"
            labelText={t('FieldDatumPlanovani')}
            value={values.date}
            onChange={(date) => setValues({ ...values, date })}
          />
          <TimePicker
            id="serie-planovani-time"
            labelText={t('FieldCasPlanovani')}
            placeholder={t('TimePlaceholder')}
            maxLength={TIME_MAX_LENGTH}
            value={values.time}
            invalid={values.time !== '' && !isTimeValid}
            invalidText={t('TimeInvalid')}
            onChange={(event) =>
              setValues({ ...values, time: event.target.value })
            }
          />
        </Stack>
        {errorMessages && (
          <ErrorNotification
            title={t('PlanovaniSaveFailed')}
            messages={errorMessages}
          />
        )}
      </Stack>
    </Modal>
  );
};
