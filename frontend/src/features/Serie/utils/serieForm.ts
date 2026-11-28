import type { SerieDetail, UpdateSerieRequest } from '../../../api/serie';

export type SerieFormValues = {
  name: string;
  ctSimDatum: string | undefined;
  note: string;
};

export function toSerieFormValues(serie: SerieDetail): SerieFormValues {
  return {
    name: serie.name,
    ctSimDatum: serie.ctSimDatum,
    note: serie.note ?? '',
  };
}

export function toUpdateSerieRequest(
  values: SerieFormValues
): UpdateSerieRequest {
  return {
    name: values.name.trim(),
    ctSimDatum: values.ctSimDatum ?? null,
    note: values.note || null,
    preserveFyzikStages: true,
    preserveZakresleni: true,
    preserveZahajeni: true,
  };
}

export function isSerieFormValid(values: SerieFormValues): boolean {
  return values.name.trim() !== '';
}
