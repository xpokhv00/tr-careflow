import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { mockLegacyMigrationRun } from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  getText,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationHistoryTable } from './MigrationHistoryTable';

describe('MigrationHistoryTable', () => {
  it('should show the title, the number of runs and every column', async () => {
    renderTable([
      mockLegacyMigrationRun({ legacyMigrationRunID: 2 }),
      mockLegacyMigrationRun({ legacyMigrationRunID: 1 }),
    ]);

    expect(
      within(await findTable())
        .getAllByRole('columnheader')
        .map(getText)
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
    expect(
      screen.getByRole('heading', { name: 'Historie migrací' })
    ).toBeVisible();
    expect(screen.getByText('2 migrace')).toBeVisible();
  });

  it('should show when, by whom and from what a run was started, with its totals', async () => {
    renderTable([
      mockRunWithIssues({
        source: 'Upload',
        sourceFormat: 'SqlScripts',
        sourceFiles: ['01-codebooks.sql', '02-patients.sql'],
        startedAt: '2026-01-15T10:30:00',
        startedBy: 'fyzik1',
      }),
    ]);

    expect(await getRows()).toEqual([
      [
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
        'Zobrazit výsledek',
      ],
    ]);
  });

  it('should tell a run made at the start of the application from an upload', async () => {
    renderTable([
      mockLegacyMigrationRun({
        source: 'Startup',
        sourceFormat: 'AccessDatabase',
        startedBy: 'SYSTEM',
      }),
    ]);

    expect((await getRows())[0]?.slice(1, 4)).toEqual([
      'SYSTEM',
      'Start aplikace',
      'Databáze Access',
    ]);
  });

  it('should say that no migration has run yet', async () => {
    renderTable([]);

    expect(
      await screen.findByText('Zatím neproběhla žádná migrace')
    ).toBeVisible();
  });

  describe('when there are more runs than fit on a page', () => {
    it('should show the first twenty and the rest on the next page', async () => {
      renderTable(
        Array.from({ length: 23 }, (_run, index) =>
          mockLegacyMigrationRun({
            legacyMigrationRunID: index + 1,
            startedBy: `fyzik${index + 1}`,
          })
        )
      );

      expect(await getRows()).toHaveLength(20);

      await userEvent.click(
        screen.getByRole('button', { name: 'Další stránka' })
      );

      expect(await getRows()).toHaveLength(3);
      expect(screen.getByText('fyzik23')).toBeVisible();
    });
  });

  describe('when the user asks for the result of a run', () => {
    it('should ask to open that run', async () => {
      const onOpen = vi.fn();
      const run = mockLegacyMigrationRun({ startedAt: '2026-01-15T10:30:00' });
      renderTable([run], onOpen);

      await userEvent.click(
        await screen.findByRole('button', {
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

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Historie migrací' });
}

async function getRows(): Promise<Array<Array<string>>> {
  return getTableRows(await findTable()).map(getCellTexts);
}
