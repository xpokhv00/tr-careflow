import { describe, expect, it } from 'vitest';
import { mockSerieDetail, mockWorkflow } from '../../../test/mocks/serie';
import { mockSerieFormValues } from '../test/mocks/serieForm';
import {
  isSerieFormValid,
  toSerieFormValues,
  toUpdateSerieRequest,
} from './serieForm';

describe('serieForm', () => {
  describe('toSerieFormValues', () => {
    it('should prefill the form with the name, the CT simulation and the note of the series', () => {
      const serie = mockSerieDetail({
        name: 'C1',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: '2026-03-16',
        zakresleniDatum: '2026-03-05',
        note: 'Boost',
        workflow: mockWorkflow({
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 3, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-03T08:15:00',
          },
        }),
      });

      expect(toSerieFormValues(serie)).toEqual({
        name: 'C1',
        ctSimDatum: '2026-03-02',
        note: 'Boost',
      });
    });

    it('should start with an empty note for a series without one', () => {
      expect(toSerieFormValues(mockSerieDetail()).note).toBe('');
    });
  });

  describe('toUpdateSerieRequest', () => {
    it('should send the values and keep every workflow stage as it is', () => {
      expect(
        toUpdateSerieRequest(
          mockSerieFormValues({
            name: 'C1 boost',
            ctSimDatum: '2026-03-02',
            note: 'Boost',
          })
        )
      ).toEqual({
        name: 'C1 boost',
        ctSimDatum: '2026-03-02',
        note: 'Boost',
        preserveFyzikStages: true,
        preserveZakresleni: true,
        preserveZahajeni: true,
      });
    });

    it('should trim the name and send null for every value that was left empty', () => {
      expect(
        toUpdateSerieRequest(mockSerieFormValues({ name: ' C1 ' }))
      ).toMatchObject({ name: 'C1', ctSimDatum: null, note: null });
    });
  });

  describe('isSerieFormValid', () => {
    it('should accept a named series', () => {
      expect(isSerieFormValid(mockSerieFormValues({ name: 'C1' }))).toBe(true);
    });

    it('should reject a series without a name', () => {
      expect(isSerieFormValid(mockSerieFormValues({ name: '  ' }))).toBe(false);
    });
  });
});
