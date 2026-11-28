import { describe, expect, it } from 'vitest';
import {
  getDashboardToday,
  getNextDashboardDate,
  getPreviousDashboardDate,
  isDashboardDate,
} from './dashboardDate';

describe('dashboardDate', () => {
  describe('getDashboardToday', () => {
    it.each([
      ['2026-11-10T08:00:00+01:00', '2026-11-10'],
      ['2026-11-10T22:59:59Z', '2026-11-10'],
      ['2026-11-10T23:00:00Z', '2026-11-11'],
      ['2026-07-10T22:00:00Z', '2026-07-11'],
    ])(
      'should give the calendar day in Prague at %s as %s',
      (now, expected) => {
        expect(getDashboardToday(new Date(now))).toBe(expected);
      }
    );
  });

  describe('isDashboardDate', () => {
    it.each([
      ['0001-01-03', false],
      ['0001-01-04', true],
      ['2026-11-10', true],
      ['9999-12-28', true],
      ['9999-12-29', false],
    ])('should say whether the API accepts %s: %s', (isoDate, expected) => {
      expect(isDashboardDate(isoDate)).toBe(expected);
    });
  });

  describe('getPreviousDashboardDate', () => {
    it.each([
      ['2026-11-10', '2026-11-09'],
      ['2026-03-01', '2026-02-28'],
      ['0001-01-05', '0001-01-04'],
    ])('should go from %s back to %s', (isoDate, expected) => {
      expect(getPreviousDashboardDate(isoDate)).toBe(expected);
    });

    it('should have no day before the first day the API accepts', () => {
      expect(getPreviousDashboardDate('0001-01-04')).toBeUndefined();
    });
  });

  describe('getNextDashboardDate', () => {
    it.each([
      ['2026-11-10', '2026-11-11'],
      ['2026-12-31', '2027-01-01'],
      ['9999-12-27', '9999-12-28'],
    ])('should go from %s on to %s', (isoDate, expected) => {
      expect(getNextDashboardDate(isoDate)).toBe(expected);
    });

    it('should have no day after the last day the API accepts', () => {
      expect(getNextDashboardDate('9999-12-28')).toBeUndefined();
    });
  });
});
