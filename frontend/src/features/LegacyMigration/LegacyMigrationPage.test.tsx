import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  mockGetLegacyMigrationRuns,
  mockLegacyMigrationRun,
  mockStartLegacyMigration,
} from '../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../test/renderWithProviders';
import { screen, within } from '../../test/ui5/screen';
import { LegacyMigrationPage } from './LegacyMigrationPage';

describe('LegacyMigrationPage', () => {
  it('should offer a new migration above the history of runs', async () => {
    renderWithProviders(<LegacyMigrationPage />, {
      mocks: [mockGetLegacyMigrationRuns()],
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Migrace dat ze starého systému',
      })
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Nová migrace' })).toBeVisible();
    expect(
      await screen.findByRole('grid', { name: 'Historie migrací' })
    ).toBeVisible();
  });

  describe('when a migration saves data', () => {
    it('should add the run to the history', async () => {
      const saved = mockLegacyMigrationRun({
        legacyMigrationRunID: 2,
        dryRun: false,
        startedBy: 'fyzik2',
      });
      renderWithProviders(<LegacyMigrationPage />, {
        mocks: [
          mockGetLegacyMigrationRuns({ result: [] }),
          mockStartLegacyMigration({
            result: mockLegacyMigrationRun({ dryRun: true }),
          }),
          mockStartLegacyMigration({ result: saved }),
          mockGetLegacyMigrationRuns({ result: [saved] }),
        ],
      });
      await screen.findByText('Zatím neproběhla žádná migrace');
      await userEvent.upload(
        screen.getByLabelText(
          'Přetáhněte soubory sem nebo klikněte a vyberte je'
        ),
        [new File(['data'], 'radioterapie.accdb')]
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      );
      await screen.findByRole('heading', { name: 'Výsledek kontroly' });
      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      await userEvent.click(
        within(
          await screen.findByRole('dialog', { name: 'Převést data' })
        ).getByRole('button', { name: 'Převést data' })
      );

      expect(
        await within(
          await screen.findByRole('grid', { name: 'Historie migrací' })
        ).findByText('fyzik2')
      ).toBeVisible();
    });
  });
});
