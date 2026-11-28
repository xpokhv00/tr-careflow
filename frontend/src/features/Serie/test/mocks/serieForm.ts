import type { SerieFormValues } from '../../utils/serieForm';

export function mockSerieFormValues(
  overrides: Partial<SerieFormValues> = {}
): SerieFormValues {
  return {
    name: 'C1',
    ctSimDatum: undefined,
    note: '',
    ...overrides,
  };
}
