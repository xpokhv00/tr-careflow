import type {
  SerieDetail,
  UpdateSerieRequest,
  WorkflowUserStep,
} from '../../../api/serie';
import {
  isValidTime,
  joinLocalDateTime,
  splitLocalDateTime,
} from '../../../shared/utils/date';
import type { LocalDateTimeParts } from '../../../shared/utils/date';

export type WorkflowStepValues = LocalDateTimeParts & {
  uzivatelId: number | undefined;
};

export type SerieFormValues = {
  name: string;
  ctSimDatum: string | undefined;
  zahajeniDatum: string | undefined;
  zakresleniDatum: string | undefined;
  stazeni: WorkflowStepValues;
  konturace: WorkflowStepValues;
  planovani: WorkflowStepValues;
  note: string;
};

export function toSerieFormValues(serie: SerieDetail): SerieFormValues {
  return {
    name: serie.name,
    ctSimDatum: serie.ctSimDatum,
    zahajeniDatum: serie.zahajeniDatum,
    zakresleniDatum: serie.zakresleniDatum,
    stazeni: toWorkflowStepValues(serie.workflow.step2Stazeni),
    konturace: toWorkflowStepValues(serie.workflow.step3Konturace),
    planovani: toWorkflowStepValues(serie.workflow.step5Planovani),
    note: serie.note ?? '',
  };
}

export function toUpdateSerieRequest(
  values: SerieFormValues
): UpdateSerieRequest {
  return {
    name: values.name.trim(),
    ctSimDatum: values.ctSimDatum ?? null,
    zahajeniDatum: values.zahajeniDatum ?? null,
    zakresleniDatum: values.zakresleniDatum ?? null,
    stazeniUzivatelId: values.stazeni.uzivatelId ?? null,
    stazenoDatumCas: joinLocalDateTime(values.stazeni) ?? null,
    konturaceUzivatelId: values.konturace.uzivatelId ?? null,
    konturaceDatumCas: joinLocalDateTime(values.konturace) ?? null,
    planovaniUzivatelId: values.planovani.uzivatelId ?? null,
    planovaniDatumCas: joinLocalDateTime(values.planovani) ?? null,
    note: values.note || null,
  };
}

export function isWorkflowStepTimeValid({ time }: WorkflowStepValues): boolean {
  return time === '' || isValidTime(time);
}

export function isSerieFormValid(values: SerieFormValues): boolean {
  return (
    values.name.trim() !== '' &&
    [values.stazeni, values.konturace, values.planovani].every(
      isWorkflowStepTimeValid
    )
  );
}

function toWorkflowStepValues(step: WorkflowUserStep): WorkflowStepValues {
  return {
    uzivatelId: step.uzivatel?.uzivatelID,
    ...splitLocalDateTime(step.datumCas),
  };
}
