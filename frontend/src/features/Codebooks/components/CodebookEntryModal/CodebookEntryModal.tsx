import {
  Checkbox,
  Modal,
  NumberInput,
  Stack,
  TextArea,
  TextInput,
} from '@carbon/react';
import { useState } from 'react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { translateNumberInput } from '../../../../shared/utils/carbonTranslations';
import {
  isCodebookFormValid,
  isPlanningDaysValid,
  toCodebookFormValues,
} from '../../utils/codebookEntry';
import type {
  CodebookEntry,
  CodebookFormValues,
} from '../../utils/codebookEntry';

const NOTE_ROWS = 3;
const MIN_PLANNING_DAYS = 0;

type CodebookEntryModalProps = {
  heading: string;
  entry: CodebookEntry | undefined;
  hasTechnikaFields: boolean;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (values: CodebookFormValues) => void;
  onClose: () => void;
};

export const CodebookEntryModal: React.FC<CodebookEntryModalProps> = ({
  heading,
  entry,
  hasTechnikaFields,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useCodebooksTranslation();
  const [values, setValues] = useState(() => toCodebookFormValues(entry));

  const handleSubmit = (): void => {
    if (isCodebookFormValid(values)) {
      onSubmit(values);
    }
  };

  return (
    <Modal
      open
      size="sm"
      modalHeading={heading}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={!isCodebookFormValid(values)}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <TextInput
          id="codebook-entry-name"
          labelText={t('FieldName')}
          value={values.name}
          onChange={(event) =>
            setValues({ ...values, name: event.target.value })
          }
        />
        <TextArea
          id="codebook-entry-note"
          labelText={t('FieldNote')}
          rows={NOTE_ROWS}
          value={values.note}
          onChange={(event) =>
            setValues({ ...values, note: event.target.value })
          }
        />
        {hasTechnikaFields && (
          <NumberInput
            id="codebook-entry-planning-days"
            label={t('FieldPlanningDays')}
            allowEmpty
            min={MIN_PLANNING_DAYS}
            value={values.planningDays}
            invalid={!isPlanningDaysValid(values.planningDays)}
            invalidText={t('PlanningDaysInvalid')}
            translateWithId={translateNumberInput}
            onChange={(_event, { value }) =>
              setValues({ ...values, planningDays: String(value) })
            }
          />
        )}
        <Checkbox
          id="codebook-entry-aktivni"
          labelText={t('FieldAktivni')}
          checked={values.aktivni}
          onChange={(_event, { checked }) =>
            setValues({ ...values, aktivni: checked })
          }
        />
        {hasTechnikaFields && (
          <Checkbox
            id="codebook-entry-requires-verification"
            labelText={t('FieldRequiresVerification')}
            checked={values.requiresVerification}
            onChange={(_event, { checked }) =>
              setValues({ ...values, requiresVerification: checked })
            }
          />
        )}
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
