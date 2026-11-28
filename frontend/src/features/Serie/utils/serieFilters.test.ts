import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SERIE_FILTERS,
  getArchivovanoFilter,
  toSerieListParams,
} from './serieFilters';

describe('serieFilters', () => {
  describe('toSerieListParams', () => {
    it('should request only active series when the filters are untouched', () => {
      expect(
        toSerieListParams(DEFAULT_SERIE_FILTERS, { page: 1, pageSize: 20 })
      ).toEqual({
        page: 1,
        pageSize: 20,
        search: undefined,
        archivovano: false,
        stazeniUzivatelId: undefined,
        planovaniUzivatelId: undefined,
        zahajeniOd: undefined,
        zahajeniDo: undefined,
        kPlanovani: undefined,
        urgentOvs: undefined,
      });
    });

    it('should pass every filled filter to the API', () => {
      expect(
        toSerieListParams(
          {
            search: 'Svoboda',
            stav: 'archived',
            stazeniUzivatelId: 3,
            planovaniUzivatelId: 4,
            zahajeni: { from: '2026-01-01', to: '2026-01-31' },
            kPlanovani: true,
            urgentOvs: true,
          },
          { page: 2, pageSize: 50 }
        )
      ).toEqual({
        page: 2,
        pageSize: 50,
        search: 'Svoboda',
        archivovano: true,
        stazeniUzivatelId: 3,
        planovaniUzivatelId: 4,
        zahajeniOd: '2026-01-01',
        zahajeniDo: '2026-01-31',
        kPlanovani: true,
        urgentOvs: true,
      });
    });
  });

  describe('getArchivovanoFilter', () => {
    it.each([
      ['active', false],
      ['archived', true],
      ['all', undefined],
    ] as const)('should map the "%s" state to %s', (stav, archivovano) => {
      expect(getArchivovanoFilter(stav)).toBe(archivovano);
    });
  });
});
