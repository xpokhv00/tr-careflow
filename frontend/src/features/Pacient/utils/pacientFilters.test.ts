import { describe, expect, it } from 'vitest';
import { DEFAULT_PACIENT_FILTERS, toPacientListParams } from './pacientFilters';

const PAGING = { page: 2, pageSize: 25 };

describe('pacientFilters', () => {
  describe('toPacientListParams', () => {
    it('should ask for every series of the page when no filter is set', () => {
      expect(toPacientListParams(DEFAULT_PACIENT_FILTERS, PAGING)).toEqual({
        page: 2,
        pageSize: 25,
        search: undefined,
        archivovano: undefined,
        stazeniUzivatelId: undefined,
        konturaceUzivatelId: undefined,
        planovaniUzivatelId: undefined,
        ctSimOd: undefined,
        ctSimDo: undefined,
        zahajeniOd: undefined,
        zahajeniDo: undefined,
        zakresleniOd: undefined,
        zakresleniDo: undefined,
      });
    });

    it('should pass the search text, the workers and the date ranges', () => {
      expect(
        toPacientListParams(
          {
            search: 'Svoboda',
            stav: 'all',
            stazeniUzivatelId: 3,
            konturaceUzivatelId: 7,
            planovaniUzivatelId: 4,
            ctSim: { from: '2026-03-01', to: '2026-03-05' },
            zahajeni: { from: '2026-03-10', to: '2026-03-20' },
            zakresleni: { from: '2026-03-06', to: '2026-03-09' },
          },
          PAGING
        )
      ).toEqual({
        page: 2,
        pageSize: 25,
        search: 'Svoboda',
        archivovano: undefined,
        stazeniUzivatelId: 3,
        konturaceUzivatelId: 7,
        planovaniUzivatelId: 4,
        ctSimOd: '2026-03-01',
        ctSimDo: '2026-03-05',
        zahajeniOd: '2026-03-10',
        zahajeniDo: '2026-03-20',
        zakresleniOd: '2026-03-06',
        zakresleniDo: '2026-03-09',
      });
    });

    it.each([
      ['all', undefined],
      ['active', false],
      ['archived', true],
    ] as const)(
      'should turn the status "%s" into archivovano = %s',
      (stav, archivovano) => {
        expect(
          toPacientListParams({ ...DEFAULT_PACIENT_FILTERS, stav }, PAGING)
            .archivovano
        ).toBe(archivovano);
      }
    );
  });
});
