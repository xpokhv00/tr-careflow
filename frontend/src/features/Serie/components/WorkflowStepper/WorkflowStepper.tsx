import {
  ProgressBar,
  ProgressIndicator,
  ProgressStep,
  Stack,
} from '@carbon/react';
import type { Workflow } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { translateProgressStep } from '../../../../shared/utils/carbonTranslations';
import { formatDate } from '../../../../shared/utils/date';

type WorkflowStepperProps = {
  workflow: Workflow;
};

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  workflow,
}) => {
  const { t } = useSerieTranslation();
  const { completedSteps, totalSteps } = workflow;
  const steps = [
    {
      label: t('StepCtSim'),
      isDone: workflow.step1CtSim.done,
      detail: formatDate(workflow.step1CtSim.datum),
    },
    {
      label: t('StepStazeni'),
      isDone: workflow.step2Stazeni.done,
      detail: workflow.step2Stazeni.uzivatel?.fullName,
    },
    {
      label: t('StepKonturace'),
      isDone: workflow.step3Konturace.done,
      detail: workflow.step3Konturace.uzivatel?.fullName,
    },
    {
      label: t('StepZakresleni'),
      isDone: workflow.step4Zakresleni.done,
      detail: formatDate(workflow.step4Zakresleni.datum),
      isMissing: workflow.zakresleniChybi,
    },
    {
      label: t('StepPlanovani'),
      isDone: workflow.step5Planovani.done,
      detail: workflow.step5Planovani.uzivatel?.fullName,
      isMissing: workflow.planovatChybi,
    },
  ];
  const firstOpenStepIndex = steps.findIndex((step) => !step.isDone);

  return (
    <Stack gap={6}>
      <ProgressIndicator
        spaceEqually
        currentIndex={
          firstOpenStepIndex === -1 ? steps.length : firstOpenStepIndex
        }
      >
        {steps.map((step) => (
          <ProgressStep
            key={step.label}
            label={step.label}
            secondaryLabel={step.detail}
            complete={step.isDone}
            invalid={!step.isDone && step.isMissing}
            translateWithId={translateProgressStep}
          />
        ))}
      </ProgressIndicator>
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
