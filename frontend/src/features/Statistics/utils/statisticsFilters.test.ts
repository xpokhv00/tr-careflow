import { describe, expect, it } from 'vitest';
import {
  hasZahajeniFilter,
  parsePlanStatisticsTyp,
  parseStatisticsView,
  toPlanStatisticsParams,
  toStatisticsParams,
} from './statisticsFilters';

describe('statisticsFilters', () => {
  describe('toStatisticsParams', () => {
    it('should send the range as the start-date limits', () => {
      expect(
        toStatisticsParams({ from: '2026-01-01', to: '2026-01-31' })
      ).toEqual({ zahajeniOd: '2026-01-01', zahajeniDo: '2026-01-31' });
    });

    it('should leave out the limits of an empty range', () => {
      expect(toStatisticsParams({ from: undefined, to: undefined })).toEqual({
        zahajeniOd: undefined,
        zahajeniDo: undefined,
      });
    });
  });

  describe('toPlanStatisticsParams', () => {
    it('should send the range and whose plans are counted', () => {
      expect(
        toPlanStatisticsParams(
          { from: '2026-01-01', to: '2026-01-31' },
          'Lekari'
        )
      ).toEqual({ od: '2026-01-01', doDate: '2026-01-31', typ: 'Lekari' });
    });
  });

  describe('hasZahajeniFilter', () => {
    it.each([
      [{ from: undefined, to: undefined }, false],
      [{ from: '2026-01-01', to: undefined }, true],
      [{ from: undefined, to: '2026-01-31' }, true],
      [{ from: '2026-01-01', to: '2026-01-31' }, true],
    ])('should say that %o is set: %s', (range, expected) => {
      expect(hasZahajeniFilter(range)).toBe(expected);
    });
  });

  describe('parseStatisticsView', () => {
    it.each([
      ['plany', 'plany'],
      ['workload', 'workload'],
      ['Fyzici', undefined],
      [undefined, undefined],
    ])('should read the view "%s" as %s', (value, expected) => {
      expect(parseStatisticsView(value)).toBe(expected);
    });
  });

  describe('parsePlanStatisticsTyp', () => {
    it.each([
      ['Fyzici', 'Fyzici'],
      ['Lekari', 'Lekari'],
      ['plany', undefined],
      [undefined, undefined],
    ])('should read whose plans "%s" are as %s', (value, expected) => {
      expect(parsePlanStatisticsTyp(value)).toBe(expected);
    });
  });
});
