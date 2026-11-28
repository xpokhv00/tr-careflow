import type { HttpHandler } from 'msw';
import type {
  LegacyEntitySummary,
  LegacyMigrationIssue,
  LegacyMigrationRun,
} from '../../api/legacyMigration';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

export function mockLegacyEntitySummary(
  overrides: Partial<LegacyEntitySummary> = {}
): LegacyEntitySummary {
  return {
    entity: 'Pacient',
    read: 10,
    created: 8,
    updated: 1,
    unchanged: 1,
    skipped: 0,
    ...overrides,
  };
}

export function mockLegacyMigrationIssue(
  overrides: Partial<LegacyMigrationIssue> = {}
): LegacyMigrationIssue {
  return {
    severity: 'Error',
    code: 'InvalidBirthNumber',
    entity: 'Pacient',
    legacyId: '38502',
    message: "Rodné číslo '111111' nemá 10 číslic.",
    ...overrides,
  };
}

export function mockLegacyMigrationRun(
  overrides: Partial<LegacyMigrationRun> = {}
): LegacyMigrationRun {
  return {
    legacyMigrationRunID: 1,
    dryRun: false,
    source: 'Upload',
    sourceFormat: 'AccessDatabase',
    sourceFiles: ['radioterapie.accdb'],
    status: 'Completed',
    startedAt: '2026-01-15T10:30:00',
    finishedAt: '2026-01-15T10:31:00',
    startedBy: 'fyzik1',
    entities: [mockLegacyEntitySummary()],
    issues: [],
    ...overrides,
  };
}

export function mockGetLegacyMigrationRuns(
  options: MockOptions<Array<LegacyMigrationRun>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/legacy-migration/runs',
    result: [mockLegacyMigrationRun()],
    ...options,
  });
}

export function mockStartLegacyMigration(
  options: MockOptions<LegacyMigrationRun> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/legacy-migration/runs',
    result: mockLegacyMigrationRun(),
    ...options,
  });
}
