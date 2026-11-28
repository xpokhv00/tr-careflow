import {
  Button,
  ProgressBar,
  ProgressIndicator,
  ProgressStep,
  Stack,
} from '@carbon/react';
import type { SerieWorkflowStage, Workflow } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { translateProgressStep } from '../../../../shared/utils/carbonTranslations';
import { formatDate, formatLocalDateTime } from '../../../../shared/utils/date';
import { getWorkflowSteps } from '../../utils/workflowSteps';
import type { WorkflowStep } from '../../utils/workflowSteps';
import styles from './WorkflowStepper.module.scss';

const DETAIL_SEPARATOR = ' · ';

type WorkflowStepperProps = {
  workflow: Workflow;
  recordableStages: Array<SerieWorkflowStage>;
  isRecordingDisabled: boolean;
  onRecord: (stage: SerieWorkflowStage) => void;
};

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  workflow,
  recordableStages,
  isRecordingDisabled,
  onRecord,
}) => {
  const { t } = useSerieTranslation();
  const { completedSteps, totalSteps } = workflow;
  const steps = getWorkflowSteps(workflow);
  const firstOpenStepIndex = steps.findIndex((step) => !step.isDone);

  const localizeStage = (stage: SerieWorkflowStage): string => {
    switch (stage) {
      case 'Stazeni':
        return t('StepStazeni');
      case 'Zakresleni':
        return t('StepZakresleni');
      case 'Planovani':
        return t('StepPlanovani');
      case 'Zahajeni':
        return t('StepZahajeni');
    }
  };

  const localizeRecordAction = (stage: SerieWorkflowStage): string => {
    switch (stage) {
      case 'Stazeni':
        return t('RecordStazeni');
      case 'Zakresleni':
        return t('RecordZakresleni');
      case 'Planovani':
        return workflow.step5Planovani.done
          ? t('RecordPlanovaniAgain')
          : t('RecordPlanovani');
      case 'Zahajeni':
        return t('RecordZahajeni');
    }
  };

  return (
    <Stack gap={6}>
      <ProgressIndicator
        vertical
        currentIndex={
          firstOpenStepIndex === -1 ? steps.length : firstOpenStepIndex
        }
      >
        {steps.map((step) => (
          <ProgressStep
            key={step.stage}
            label={localizeStage(step.stage)}
            secondaryLabel={getStepDetail(step)}
            complete={step.isDone}
            invalid={!step.isDone && step.isMissing}
            translateWithId={translateProgressStep}
          />
        ))}
      </ProgressIndicator>
      {recordableStages.length > 0 && (
        <div
          role="group"
          aria-label={t('WorkflowActions')}
          className={styles.actions}
        >
          {recordableStages.map((stage) => (
            <Button
              key={stage}
              kind="tertiary"
              size="sm"
              disabled={isRecordingDisabled}
              onClick={() => onRecord(stage)}
            >
              {localizeRecordAction(stage)}
            </Button>
          ))}
        </div>
      )}
      <ProgressBar
        label={t('WorkflowProgressLabel')}
        helperText={t('WorkflowProgress', {
          completed: completedSteps,
          count: totalSteps,
        })}
        value={completedSteps}
        max={totalSteps}
        status={completedSteps === totalSteps ? 'finished' : 'active'}
      />
    </Stack>
  );
};

function getStepDetail({
  uzivatelFullName,
  dateTime,
  date,
}: WorkflowStep): string | undefined {
  const when = formatLocalDateTime(dateTime) ?? formatDate(date);
  const details = [uzivatelFullName, when].filter(
    (detail) => detail !== undefined
  );
  return details.length > 0 ? details.join(DETAIL_SEPARATOR) : undefined;
}
