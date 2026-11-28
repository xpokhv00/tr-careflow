import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  mockGetLegacyMigrationRuns,
  mockLegacyMigrationRun,
} from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationHistoryContainer } from './MigrationHistoryContainer';

describe('MigrationHistoryContainer', () => {
  it('should load the runs, newest first as the API returns them', async () => {
    renderHistory([
      mockGetLegacyMigrationRuns({
        result: [
          mockLegacyMigrationRun({
            legacyMigrationRunID: 2,
            startedBy: 'fyzik1',
          }),
          mockLegacyMigrationRun({
            legacyMigrationRunID: 1,
            startedBy: 'SYSTEM',
          }),
        ],
      }),
    ]);

    expect(await screen.findByText('fyzik1')).toBeVisible();
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[1]?.textContent)
    ).toEqual(['fyzik1', 'SYSTEM']);
  });

  it('should explain that the history could not be loaded', async () => {
    renderHistory([mockGetLegacyMigrationRuns({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user opens a run', () => {
    it('should show its details and its report', async () => {
      renderHistory([
        mockGetLegacyMigrationRuns({
          result: [
            mockRunWithIssues({
              startedAt: '2026-01-15T10:30:00',
              finishedAt: '2026-01-15T10:31:00',
              startedBy: 'fyzik1',
              sourceFiles: ['radioterapie.accdb'],
            }),
          ],
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Zobrazit výsledek migrace z 15.01.2026 11:30',
        })
      );

      const dialog = screen.getByRole('dialog');
      expect(
        within(dialog).getByRole('heading', {
          name: 'Migrace z 15.01.2026 11:30',
        })
      ).toBeVisible();
      expect(
        within(dialog).getByRole('table', { name: 'Údaje o migraci' })
      ).toHaveTextContent('Dokončeno15.01.2026 11:31');
      expect(
        within(dialog).getByRole('table', { name: 'Převedené záznamy' })
      ).toBeVisible();
      expect(within(dialog).getByText('Rozdílné jméno pacienta')).toBeVisible();
    });

    it('should return to the history when the detail is closed', async () => {
      renderHistory([mockGetLegacyMigrationRuns()]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Zobrazit výsledek migrace z 15.01.2026 11:30',
        })
      );

      await userEvent.click(screen.getByRole('button', { name: 'Zavřít' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});

function renderHistory(mocks: Array<HttpHandler>): void {
  renderWithProviders(<MigrationHistoryContainer />, { mocks });
}
