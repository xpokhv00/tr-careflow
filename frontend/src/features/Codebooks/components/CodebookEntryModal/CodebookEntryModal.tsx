import { CheckBox } from '@ui5/webcomponents-react/CheckBox';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { TextArea } from '@ui5/webcomponents-react/TextArea';
import { useState } from 'react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';
import {
  isCodebookFormValid,
  isPlanningDaysValid,
  toCodebookFormValues,
} from '../../utils/codebookEntry';
import type {
  CodebookEntry,
  CodebookFormValues,
} from '../../utils/codebookEntry';
import styles from './CodebookEntryModal.module.css';

const NAME_ID = 'codebook-entry-name';
const NOTE_ID = 'codebook-entry-note';
const PLANNING_DAYS_ID = 'codebook-entry-planning-days';
const NOTE_ROWS = 3;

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
    <FormDialog
      title={heading}
      submitText={t('Save')}
      isSubmitDisabled={!isCodebookFormValid(values)}
      isSubmitting={isSaving}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {errorMessages && (
        <ErrorNotification title={t('SavingFailed')} messages={errorMessages} />
      )}
      <FlexBox direction="Column">
        <Label for={NAME_ID} required>
          {t('FieldName')}
        </Label>
        <Input
          id={NAME_ID}
          className={styles.field}
          required
          value={values.name}
          onInput={(event) =>
            setValues({ ...values, name: event.target.value })
          }
        />
      </FlexBox>
      <FlexBox direction="Column">
        <Label for={NOTE_ID}>{t('FieldNote')}</Label>
        <TextArea
          id={NOTE_ID}
          rows={NOTE_ROWS}
          value={values.note}
          onInput={(event) =>
            setValues({ ...values, note: event.target.value })
          }
        />
      </FlexBox>
      {hasTechnikaFields && (
        <FlexBox direction="Column">
          <Label for={PLANNING_DAYS_ID}>{t('FieldPlanningDays')}</Label>
          <Input
            id={PLANNING_DAYS_ID}
            className={styles.field}
            type="Number"
            value={values.planningDays}
            valueState={
              isPlanningDaysValid(values.planningDays) ? 'None' : 'Negative'
            }
            valueStateMessage={<span>{t('PlanningDaysInvalid')}</span>}
            onInput={(event) =>
              setValues({ ...values, planningDays: event.target.value })
            }
          />
        </FlexBox>
      )}
      <FlexBox direction="Column">
        <CheckBox
          text={t('FieldAktivni')}
          checked={values.aktivni}
          onChange={(event) =>
            setValues({ ...values, aktivni: event.target.checked })
          }
        />
        {hasTechnikaFields && (
          <CheckBox
            text={t('FieldRequiresVerification')}
            checked={values.requiresVerification}
            onChange={(event) =>
              setValues({
                ...values,
                requiresVerification: event.target.checked,
              })
            }
          />
        )}
      </FlexBox>
    </FormDialog>
  );
};
