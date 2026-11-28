import { describe, expect, it } from 'vitest';
import {
  mockLegacyEntitySummary,
  mockLegacyMigrationIssue,
} from '../../../test/mocks/legacyMigration';
import {
  parseIssueSeverityFilter,
  toEntityRows,
  toIssueRows,
} from './migrationReport';

describe('migrationReport', () => {
  describe('toEntityRows', () => {
    it('should end the kinds of records with the total of their counters', () => {
      const pacienti = mockLegacyEntitySummary({
        entity: 'Pacient',
        read: 10,
        created: 8,
        updated: 1,
        unchanged: 1,
        skipped: 0,
      });
      const serie = mockLegacyEntitySummary({
        entity: 'Serie',
        read: 5,
        created: 1,
        updated: 0,
        unchanged: 2,
        skipped: 2,
      });

      expect(toEntityRows([pacienti, serie])).toEqual([
        { ...pacienti, id: 'Pacient' },
        { ...serie, id: 'Serie' },
        {
          id: 'total',
          entity: undefined,
          read: 15,
          created: 9,
          updated: 1,
          unchanged: 3,
          skipped: 2,
        },
      ]);
    });
  });

  describe('toIssueRows', () => {
    it('should keep the order of the issues and tell equal issues apart', () => {
      const issue = mockLegacyMigrationIssue({ legacyId: '38502' });

      expect(toIssueRows([issue, issue])).toEqual([
        { ...issue, id: '0' },
        { ...issue, id: '1' },
      ]);
    });
  });

  describe('parseIssueSeverityFilter', () => {
    it.each([
      ['all', 'all'],
      ['Error', 'Error'],
      ['Warning', 'Warning'],
      ['Info', 'all'],
      [undefined, 'all'],
    ])('should read the filter "%s" as "%s"', (value, expected) => {
      expect(parseIssueSeverityFilter(value)).toBe(expected);
    });
  });
});
