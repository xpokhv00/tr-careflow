import type {
  SerieDetail,
  SerieWorkflowStage,
  Workflow,
} from '../../../api/serie';
import type { UzivatelRole } from '../../../api/session';

export type WorkflowStep = {
  stage: SerieWorkflowStage;
  isDone: boolean;
  isMissing: boolean;
  uzivatelFullName: string | undefined;
  dateTime: string | undefined;
  date: string | undefined;
};

export function getWorkflowSteps(workflow: Workflow): Array<WorkflowStep> {
  const {
    step2Stazeni,
    step3Konturace,
    step4Zakresleni,
    step5Planovani,
    stepZahajeni,
  } = workflow;
  return [
    {
      stage: 'Stazeni',
      isDone: step2Stazeni.done,
      isMissing: false,
      uzivatelFullName: step2Stazeni.uzivatel?.fullName,
      dateTime: step2Stazeni.datumCas,
      date: undefined,
    },
    {
      stage: 'Zakresleni',
      isDone: step4Zakresleni.done,
      isMissing: workflow.zakresleniChybi,
      uzivatelFullName: step3Konturace.uzivatel?.fullName,
      dateTime: step3Konturace.datumCas,
      date: step4Zakresleni.datum,
    },
    {
      stage: 'Planovani',
      isDone: step5Planovani.done,
      isMissing: workflow.planovatChybi,
      uzivatelFullName: step5Planovani.uzivatel?.fullName,
      dateTime: step5Planovani.datumCas,
      date: undefined,
    },
    {
      stage: 'Zahajeni',
      isDone: stepZahajeni.done,
      isMissing: false,
      uzivatelFullName: stepZahajeni.uzivatel?.fullName,
      dateTime: stepZahajeni.datumCas,
      date: stepZahajeni.datum,
    },
  ];
}

export function getRecordableStages(
  { archivovano, workflow }: Pick<SerieDetail, 'archivovano' | 'workflow'>,
  role: UzivatelRole | undefined
): Array<SerieWorkflowStage> {
  if (archivovano) {
    return [];
  }
  const isFyzik = role === 'Fyzik';
  const isLekar = role === 'Lekar';
  const stages: Array<SerieWorkflowStage | false> = [
    isFyzik && !workflow.step2Stazeni.done && 'Stazeni',
    isLekar && !workflow.step4Zakresleni.done && 'Zakresleni',
    isFyzik && 'Planovani',
    !workflow.stepZahajeni.done && 'Zahajeni',
  ];
  return stages.filter((stage) => stage !== false);
}
