import { describe, expect, it } from 'vitest';
import {
  addDaysToIsoDate,
  formatDate,
  formatLocalDateTime,
  formatServerDateTime,
  formatWeekday,
  getDaysUntil,
  isValidTime,
  joinLocalDateTime,
  parseIsoDate,
  splitLocalDateTime,
  toIsoDate,
  toIsoDateInTimeZone,
} from './date';

describe('date', () => {
  describe('formatDate', () => {
    it('should format an ISO date as day.month.year', () => {
      expect(formatDate('2026-03-09')).toBe('09.03.2026');
    });

    it.each([undefined, '', 'not-a-date'])(
      'should return undefined for %o',
      (value) => {
        expect(formatDate(value)).toBeUndefined();
      }
    );
  });

  describe('formatLocalDateTime', () => {
    it('should keep the wall-clock time of a date-time without a zone', () => {
      expect(formatLocalDateTime('2026-03-09T14:05:00')).toBe(
        '09.03.2026 14:05'
      );
    });

    it('should return undefined when the value is missing', () => {
      expect(formatLocalDateTime(undefined)).toBeUndefined();
    });
  });

  describe('formatServerDateTime', () => {
    it('should treat a timestamp without a zone marker as UTC and show it in local time', () => {
      expect(formatServerDateTime('2026-01-15T10:30:00')).toBe(
        '15.01.2026 11:30'
      );
    });

    it('should respect an explicit zone marker', () => {
      expect(formatServerDateTime('2026-01-15T10:30:00+01:00')).toBe(
        '15.01.2026 10:30'
      );
    });

    it('should apply daylight saving time of the local zone', () => {
      expect(formatServerDateTime('2026-07-15T10:30:00Z')).toBe(
        '15.07.2026 12:30'
      );
    });

    it('should return undefined when the value is missing', () => {
      expect(formatServerDateTime(undefined)).toBeUndefined();
    });
  });

  describe('toIsoDate', () => {
    it('should format a local date as year-month-day', () => {
      expect(toIsoDate(new Date(2026, 2, 9))).toBe('2026-03-09');
    });
  });

  describe('parseIsoDate', () => {
    it('should read an ISO date as a local day', () => {
      expect(parseIsoDate('2026-11-03')).toEqual(new Date(2026, 10, 3));
    });

    it.each([[undefined], [''], ['03.11.2026'], ['2026-13-40']])(
      'should return nothing for %s',
      (isoDate) => {
        expect(parseIsoDate(isoDate)).toBeUndefined();
      }
    );
  });

  describe('getDaysUntil', () => {
    it.each([
      ['2026-03-09', 0],
      ['2026-03-11', 2],
      ['2026-03-08', -1],
    ])('should count calendar days from today to %s as %i', (date, days) => {
      expect(getDaysUntil(date, new Date(2026, 2, 9, 23, 30))).toBe(days);
    });
  });

  describe('addDaysToIsoDate', () => {
    it.each([
      ['2026-11-10', 1, '2026-11-11'],
      ['2026-11-10', -2, '2026-11-08'],
      ['2026-12-31', 1, '2027-01-01'],
      ['2026-03-01', -1, '2026-02-28'],
      ['2026-03-28', 1, '2026-03-29'],
      ['2026-10-25', 1, '2026-10-26'],
    ])('should move %s by %i days to %s', (isoDate, days, expected) => {
      expect(addDaysToIsoDate(isoDate, days)).toBe(expected);
    });
  });

  describe('toIsoDateInTimeZone', () => {
    it.each([
      ['Europe/Prague', '2026-11-11'],
      ['America/New_York', '2026-11-10'],
    ])('should give the calendar day of %s', (timeZone, expected) => {
      expect(
        toIsoDateInTimeZone(new Date('2026-11-10T23:30:00Z'), timeZone)
      ).toBe(expected);
    });
  });

  describe('formatWeekday', () => {
    it('should name the day of the week in the given language', () => {
      expect(formatWeekday('2026-11-10', 'cs')).toBe('úterý');
    });

    it('should return undefined when the value is missing', () => {
      expect(formatWeekday(undefined, 'cs')).toBeUndefined();
    });
  });

  describe('isValidTime', () => {
    it.each(['00:00', '09:30', '23:59'])('should accept %s', (time) => {
      expect(isValidTime(time)).toBe(true);
    });

    it.each(['', '24:00', '9:30', '12:60', 'abc'])(
      'should reject %o',
      (time) => {
        expect(isValidTime(time)).toBe(false);
      }
    );
  });

  describe('splitLocalDateTime', () => {
    it('should split a date-time into an ISO date and a time', () => {
      expect(splitLocalDateTime('2026-03-09T14:05:00')).toEqual({
        date: '2026-03-09',
        time: '14:05',
      });
    });

    it('should return empty parts when the value is missing', () => {
      expect(splitLocalDateTime(undefined)).toEqual({
        date: undefined,
        time: '',
      });
    });
  });

  describe('joinLocalDateTime', () => {
    it('should join a date and a time into a date-time without a zone', () => {
      expect(joinLocalDateTime({ date: '2026-03-09', time: '14:05' })).toBe(
        '2026-03-09T14:05:00'
      );
    });

    it('should use the start of the day when the time is empty', () => {
      expect(joinLocalDateTime({ date: '2026-03-09', time: '' })).toBe(
        '2026-03-09T00:00:00'
      );
    });

    it('should return undefined when the date is missing', () => {
      expect(joinLocalDateTime({ date: undefined, time: '14:05' })).toBe(
        undefined
      );
    });

    it('should return undefined when the time is not valid', () => {
      expect(joinLocalDateTime({ date: '2026-03-09', time: '25:99' })).toBe(
        undefined
      );
    });
  });
});
