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
    it('should prefill the form with the values of the series', () => {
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
        zahajeniDatum: '2026-03-16',
        zakresleniDatum: '2026-03-05',
        stazeni: { uzivatelId: 3, date: '2026-03-03', time: '08:15' },
        konturace: { uzivatelId: undefined, date: undefined, time: '' },
        planovani: { uzivatelId: undefined, date: undefined, time: '' },
        note: 'Boost',
      });
    });
  });

  describe('toUpdateSerieRequest', () => {
    it('should send null for every value that was left empty', () => {
      expect(
        toUpdateSerieRequest(mockSerieFormValues({ name: ' C1 ' }))
      ).toEqual({
        name: 'C1',
        ctSimDatum: null,
        zahajeniDatum: null,
        zakresleniDatum: null,
        stazeniUzivatelId: null,
        stazenoDatumCas: null,
        konturaceUzivatelId: null,
        konturaceDatumCas: null,
        planovaniUzivatelId: null,
        planovaniDatumCas: null,
        note: null,
      });
    });

    it('should join the date and time of each workflow step', () => {
      const request = toUpdateSerieRequest(
        mockSerieFormValues({
          ctSimDatum: '2026-03-02',
          stazeni: { uzivatelId: 3, date: '2026-03-03', time: '08:15' },
          konturace: { uzivatelId: 7, date: '2026-03-04', time: '' },
          planovani: { uzivatelId: 3, date: undefined, time: '10:00' },
          note: 'Boost',
        })
      );

      expect(request).toMatchObject({
        ctSimDatum: '2026-03-02',
        stazeniUzivatelId: 3,
        stazenoDatumCas: '2026-03-03T08:15:00',
        konturaceUzivatelId: 7,
        konturaceDatumCas: '2026-03-04T00:00:00',
        planovaniUzivatelId: 3,
        planovaniDatumCas: null,
        note: 'Boost',
      });
    });
  });

  describe('isSerieFormValid', () => {
    it('should accept a named series with empty or well-formed times', () => {
      expect(
        isSerieFormValid(
          mockSerieFormValues({
            stazeni: { uzivatelId: 3, date: '2026-03-03', time: '08:15' },
          })
        )
      ).toBe(true);
    });

    it('should reject a series without a name', () => {
      expect(isSerieFormValid(mockSerieFormValues({ name: '  ' }))).toBe(false);
    });

    it('should reject a malformed time of a workflow step', () => {
      expect(
        isSerieFormValid(
          mockSerieFormValues({
            planovani: { uzivatelId: 3, date: '2026-03-03', time: '8:5' },
          })
        )
      ).toBe(false);
    });
  });
});
