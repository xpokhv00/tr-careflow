import type {
  LegacyMigrationIssue,
  LegacyMigrationRun,
} from '../../../../api/legacyMigration';
import {
  mockLegacyEntitySummary,
  mockLegacyMigrationIssue,
  mockLegacyMigrationRun,
} from '../../../../test/mocks/legacyMigration';

export function mockRunWithIssues(
  overrides: Partial<LegacyMigrationRun> = {}
): LegacyMigrationRun {
  return mockLegacyMigrationRun({
    status: 'CompletedWithIssues',
    entities: [
      mockLegacyEntitySummary({
        entity: 'Pacient',
        read: 118,
        created: 2,
        updated: 1,
        unchanged: 113,
        skipped: 2,
      }),
      mockLegacyEntitySummary({
        entity: 'Serie',
        read: 119,
        created: 3,
        updated: 22,
        unchanged: 90,
        skipped: 4,
      }),
    ],
    issues: [
      mockLegacyMigrationIssue({
        severity: 'Warning',
        code: 'NameMismatch',
        entity: 'Pacient',
        legacyId: '38503',
        message: 'Pacient je v záznamu 38503 veden jako Test Test.',
      }),
      mockLegacyMigrationIssue({
        severity: 'Error',
        code: 'InvalidBirthNumber',
        entity: 'Pacient',
        legacyId: '38502',
        message: "Rodné číslo '111111' nemá 10 číslic.",
      }),
      mockLegacyMigrationIssue({
        severity: 'Error',
        code: 'OrphanedRecord',
        entity: 'Serie',
        legacyId: '38504',
        message: 'Série C1 odkazuje na pacienta 38504, který nebyl převeden.',
      }),
    ],
    ...overrides,
  });
}

export function mockLegacyMigrationIssues(
  count: number
): Array<LegacyMigrationIssue> {
  return Array.from({ length: count }, (_issue, index) =>
    mockLegacyMigrationIssue({
      legacyId: String(index + 1),
      message: `Problém záznamu ${index + 1}`,
    })
  );
}
