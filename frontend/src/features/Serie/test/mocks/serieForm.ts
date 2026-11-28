import type { SerieFormValues } from '../../utils/serieForm';

export function mockSerieFormValues(
  overrides: Partial<SerieFormValues> = {}
): SerieFormValues {
  return {
    name: 'C1',
    ctSimDatum: undefined,
    zahajeniDatum: undefined,
    zakresleniDatum: undefined,
    stazeni: { uzivatelId: undefined, date: undefined, time: '' },
    konturace: { uzivatelId: undefined, date: undefined, time: '' },
    planovani: { uzivatelId: undefined, date: undefined, time: '' },
    note: '',
    ...overrides,
  };
}
