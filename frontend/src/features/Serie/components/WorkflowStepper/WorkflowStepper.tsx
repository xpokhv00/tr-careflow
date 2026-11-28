import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { ProgressIndicator } from '@ui5/webcomponents-react/ProgressIndicator';
import type { ProgressIndicatorPropTypes } from '@ui5/webcomponents-react/ProgressIndicator';
import type { SerieWorkflowStage, Workflow } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import { getWorkflowSteps } from '../../utils/workflowSteps';
import { WorkflowStep } from './WorkflowStep';
import styles from './WorkflowStepper.module.css';

const FULL_PERCENTAGE = 100;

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
    <FlexBox direction="Column" gap={SPACE.small}>
      <ol className={styles.steps} aria-label={t('SectionWorkflow')}>
        {getWorkflowSteps(workflow).map((step) => (
          <WorkflowStep
            key={step.stage}
            step={step}
            title={localizeStage(step.stage)}
            action={
              recordableStages.includes(step.stage)
                ? {
                    text: localizeRecordAction(step.stage),
                    isDisabled: isRecordingDisabled,
                    onRecord: () => onRecord(step.stage),
                  }
                : undefined
            }
          />
        ))}
      </ol>
      <ProgressIndicator
        className={styles.progress}
        accessibleName={t('WorkflowProgressLabel')}
        value={Math.round((completedSteps / totalSteps) * FULL_PERCENTAGE)}
        displayValue={t('WorkflowProgress', {
          completed: completedSteps,
          count: totalSteps,
        })}
        valueState={getProgressState(workflow)}
      />
    </FlexBox>
  );
};

function getProgressState({
  completedSteps,
  totalSteps,
  zakresleniChybi,
  planovatChybi,
}: Workflow): ProgressIndicatorPropTypes['valueState'] {
  if (completedSteps === totalSteps) {
    return 'Positive';
  }
  return zakresleniChybi || planovatChybi ? 'Critical' : 'None';
}
