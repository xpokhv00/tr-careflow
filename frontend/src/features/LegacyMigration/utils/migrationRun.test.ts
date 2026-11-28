import { describe, expect, it } from 'vitest';
import {
  mockLegacyEntitySummary,
  mockLegacyMigrationIssue,
} from '../../../test/mocks/legacyMigration';
import { countIssues, filterIssues, getRunTotals } from './migrationRun';

describe('migrationRun', () => {
  const error = mockLegacyMigrationIssue({ severity: 'Error', legacyId: '1' });
  const warning = mockLegacyMigrationIssue({
    severity: 'Warning',
    legacyId: '2',
  });

  describe('getRunTotals', () => {
    it('should add up the counters of every kind of record', () => {
      expect(
        getRunTotals([
          mockLegacyEntitySummary({
            entity: 'Pacient',
            read: 10,
            created: 8,
            updated: 1,
            unchanged: 1,
            skipped: 0,
          }),
          mockLegacyEntitySummary({
            entity: 'Serie',
            read: 5,
            created: 1,
            updated: 0,
            unchanged: 2,
            skipped: 2,
          }),
        ])
      ).toEqual({ read: 15, created: 9, updated: 1, unchanged: 3, skipped: 2 });
    });

    it('should be all zeros for a run that read nothing', () => {
      expect(getRunTotals([])).toEqual({
        read: 0,
        created: 0,
        updated: 0,
        unchanged: 0,
        skipped: 0,
      });
    });
  });

  describe('countIssues', () => {
    it.each([
      ['Error', 2],
      ['Warning', 1],
    ] as const)(
      'should count the issues of severity "%s"',
      (severity, count) => {
        expect(countIssues([error, warning, error], severity)).toBe(count);
      }
    );
  });

  describe('filterIssues', () => {
    it.each([
      ['all', [error, warning]],
      ['Error', [error]],
      ['Warning', [warning]],
    ] as const)('should keep the issues matching "%s"', (filter, issues) => {
      expect(filterIssues([error, warning], filter)).toEqual(issues);
    });
  });
});
