import { FormGroup, Stack, TimePicker } from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { isWorkflowStepTimeValid } from '../../utils/serieForm';
import type { WorkflowStepValues } from '../../utils/serieForm';

const TIME_MAX_LENGTH = 5;

type WorkflowStepFieldsProps = {
  id: string;
  legendText: string;
  userLabelText: string;
  dateLabelText: string;
  timeLabelText: string;
  users: Array<Uzivatel>;
  values: WorkflowStepValues;
  onChange: (values: WorkflowStepValues) => void;
};

export const WorkflowStepFields: React.FC<WorkflowStepFieldsProps> = ({
  id,
  legendText,
  userLabelText,
  dateLabelText,
  timeLabelText,
  users,
  values,
  onChange,
}) => {
  const { t } = useSerieTranslation();

  return (
    <FormGroup legendText={legendText}>
      <Stack gap={5}>
        <CodebookSelect
          id={`${id}-user`}
          labelText={userLabelText}
          emptyText={t('NoUser')}
          options={users.map(({ uzivatelID, fullName }) => ({
            value: uzivatelID,
            label: fullName,
          }))}
          value={values.uzivatelId}
          onChange={(uzivatelId) => onChange({ ...values, uzivatelId })}
        />
        <Stack orientation="horizontal" gap={5}>
          <DateField
            id={`${id}-date`}
            labelText={dateLabelText}
            value={values.date}
            onChange={(date) => onChange({ ...values, date })}
          />
          <TimePicker
            id={`${id}-time`}
            labelText={timeLabelText}
            placeholder={t('TimePlaceholder')}
            maxLength={TIME_MAX_LENGTH}
            value={values.time}
            invalid={!isWorkflowStepTimeValid(values)}
            invalidText={t('TimeInvalid')}
            onChange={(event) =>
              onChange({ ...values, time: event.target.value })
            }
          />
        </Stack>
      </Stack>
    </FormGroup>
  );
};
