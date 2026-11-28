import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { mockLegacyMigrationRun } from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationHistoryTable } from './MigrationHistoryTable';

describe('MigrationHistoryTable', () => {
  it('should show the title, the number of runs and every column', () => {
    renderTable([
      mockLegacyMigrationRun({ legacyMigrationRunID: 2 }),
      mockLegacyMigrationRun({ legacyMigrationRunID: 1 }),
    ]);

    expect(
      screen.getByRole('heading', { name: 'Historie migrací' })
    ).toBeVisible();
    expect(screen.getByText('2 migrace')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      'Spuštěno',
      'Spustil',
      'Zdroj',
      'Formát',
      'Soubory',
      'Stav',
      'Vytvořeno',
      'Aktualizováno',
      'Beze změny',
      'Přeskočeno',
      'Problémy',
      'Akce',
    ]);
  });

  it('should show when, by whom and from what a run was started, with its totals', () => {
    renderTable([
      mockRunWithIssues({
        source: 'Upload',
        sourceFormat: 'SqlScripts',
        sourceFiles: ['01-codebooks.sql', '02-patients.sql'],
        startedAt: '2026-01-15T10:30:00',
        startedBy: 'fyzik1',
      }),
    ]);

    expect(getCells('fyzik1').slice(0, 11)).toEqual([
      '15.01.2026 11:30',
      'fyzik1',
      'Nahrání souborů',
      'Skripty SQL',
      '01-codebooks.sql, 02-patients.sql',
      'Dokončeno s problémy',
      '5',
      '23',
      '203',
      '6',
      '3',
    ]);
  });

  it('should tell a run made at the start of the application from an upload', () => {
    renderTable([
      mockLegacyMigrationRun({
        source: 'Startup',
        sourceFormat: 'AccessDatabase',
        startedBy: 'SYSTEM',
      }),
    ]);

    expect(getCells('SYSTEM').slice(2, 4)).toEqual([
      'Start aplikace',
      'Databáze Access',
    ]);
  });

  it('should say that no migration has run yet', () => {
    renderTable([]);

    expect(screen.getByText('Zatím neproběhla žádná migrace')).toBeVisible();
  });

  describe('when the user asks for the result of a run', () => {
    it('should ask to open that run', async () => {
      const onOpen = vi.fn();
      const run = mockLegacyMigrationRun({ startedAt: '2026-01-15T10:30:00' });
      renderTable([run], onOpen);

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Zobrazit výsledek migrace z 15.01.2026 11:30',
        })
      );

      expect(onOpen).toHaveBeenCalledWith(run);
    });
  });
});

function renderTable(
  runs: Array<LegacyMigrationRun>,
  onOpen: (run: LegacyMigrationRun) => void = vi.fn()
): void {
  renderWithProviders(<MigrationHistoryTable runs={runs} onOpen={onOpen} />);
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
