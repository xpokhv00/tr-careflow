import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import {
  mockLegacyMigrationRun,
  mockStartLegacyMigration,
} from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationUploadContainer } from './MigrationUploadContainer';

const DROP_LABEL = 'Přetáhněte soubory sem nebo klikněte a vyberte je';

describe('MigrationUploadContainer', () => {
  it('should explain the two kinds of files and the two steps', async () => {
    renderUpload([]);

    expect(
      await screen.findByRole('heading', { name: 'Nová migrace' })
    ).toBeVisible();
    expect(
      screen.getByText(
        'Nahrajte data staré aplikace Plánování radioterapie: buď jednu databázi Access (.accdb, .mdb), nebo jeden či více exportních skriptů SQL (.sql, .txt).'
      )
    ).toBeVisible();
    expect(
      screen.getByText(
        'Data nejdřív zkontrolujte – kontrola nic neuloží. Teprve potom je převeďte. Migraci lze opakovat, přidá jen nové záznamy a aktualizuje změněné.'
      )
    ).toBeVisible();
  });

  it('should not allow anything until a file is chosen', async () => {
    renderUpload([]);

    expect(
      await screen.findByRole('button', { name: 'Zkontrolovat' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Převést data' })).toBeDisabled();
  });

  describe('when the user chooses files', () => {
    it('should list them and allow only the check', async () => {
      renderUpload([]);

      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['a'], '01-codebooks.sql'),
        new File(['b'], '02-patients.sql'),
      ]);

      expect(screen.getByText('01-codebooks.sql')).toBeVisible();
      expect(screen.getByText('02-patients.sql')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      ).toBeEnabled();
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeDisabled();
    });

    it('should remove a file on request', async () => {
      renderUpload([]);
      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['a'], '01-codebooks.sql'),
        new File(['b'], '02-patients.sql'),
      ]);

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Odebrat soubor 01-codebooks.sql',
        })
      );

      expect(screen.queryByText('01-codebooks.sql')).not.toBeInTheDocument();
      expect(screen.getByText('02-patients.sql')).toBeVisible();
    });
  });

  describe('when the user checks the files', () => {
    it('should upload them as a dry run and show the report', async () => {
      const onRequest = vi.fn();
      renderUpload([
        mockStartLegacyMigration({
          result: mockRunWithIssues({ dryRun: true }),
          onRequest,
        }),
      ]);
      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['INSERT INTO Pacient'], 'data.sql'),
      ]);

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      );

      expect(
        await screen.findByRole('heading', { name: 'Výsledek kontroly' })
      ).toBeVisible();
      expect(
        screen.getByText('Kontrola nic neuložila. Takto by převod dopadl.')
      ).toBeVisible();
      expect(screen.getByText('Dokončeno s problémy')).toBeVisible();
      expect(
        screen.getByRole('grid', { name: 'Problémy v datech' })
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { dryRun: 'true' },
        body: [
          {
            name: 'files',
            fileName: 'data.sql',
            content: 'INSERT INTO Pacient',
          },
        ],
      });
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeEnabled();
    });

    it('should show why the API rejected the files', async () => {
      renderUpload([
        mockStartLegacyMigration({
          status: 400,
          errorBody: {
            type: 'ValidationError',
            errors: { Files: ['Nepodporovaný formát.'] },
          },
        }),
      ]);
      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['x'], 'notes.txt'),
      ]);

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      );

      expect(await screen.findByText('Kontrola se nezdařila')).toBeVisible();
      expect(screen.getByText('Nepodporovaný formát.')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeDisabled();
    });

    it('should not allow migrating files that could not be read', async () => {
      renderUpload([
        mockStartLegacyMigration({
          result: mockLegacyMigrationRun({
            dryRun: true,
            status: 'Failed',
            entities: [],
            errorMessage: 'Soubor nelze přečíst jako databázi Access',
          }),
        }),
      ]);
      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['x'], 'fake.accdb'),
      ]);

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      );

      expect(await screen.findByText('Selhalo')).toBeVisible();
      expect(
        screen.getByText('Soubor nelze přečíst jako databázi Access')
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeDisabled();
    });

    it('should forget the report when the files change', async () => {
      renderUpload([
        mockStartLegacyMigration({
          result: mockLegacyMigrationRun({ dryRun: true }),
        }),
      ]);
      await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
        new File(['x'], 'data.sql'),
      ]);
      await userEvent.click(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      );
      await screen.findByRole('heading', { name: 'Výsledek kontroly' });

      await userEvent.click(
        screen.getByRole('button', { name: 'Odebrat soubor data.sql' })
      );

      expect(
        screen.queryByRole('heading', { name: 'Výsledek kontroly' })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeDisabled();
    });
  });

  describe('when the user migrates the checked files', () => {
    it('should ask for confirmation with the files and the expected changes', async () => {
      await renderCheckedUpload([]);

      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      const dialog = await findConfirmation();
      expect(getText(dialog)).toContain(
        'Data ze souborů data.sql se uloží do RT-CareFlow. Tento krok nelze vrátit zpět.'
      );
      expect(
        within(dialog).getByText(
          'Podle kontroly: nových záznamů 5, aktualizovaných 23, přeskočených 6.'
        )
      ).toBeVisible();
    });

    it('should upload the same files for real and show the result', async () => {
      const onRequest = vi.fn();
      await renderCheckedUpload([
        mockStartLegacyMigration({
          result: mockLegacyMigrationRun({
            dryRun: false,
            status: 'Completed',
          }),
          onRequest,
        }),
      ]);
      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      await userEvent.click(
        within(await findConfirmation()).getByRole('button', {
          name: 'Převést data',
        })
      );

      expect(
        await screen.findByRole('heading', { name: 'Výsledek převodu' })
      ).toBeVisible();
      expect(screen.getByText('Data byla uložena.')).toBeVisible();
      expect(screen.getByText('Dokončeno')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: { dryRun: 'false' },
        body: [
          {
            name: 'files',
            fileName: 'data.sql',
            content: 'INSERT INTO Pacient',
          },
        ],
      });
    });

    it('should require a new check before the next migration', async () => {
      await renderCheckedUpload([
        mockStartLegacyMigration({
          result: mockLegacyMigrationRun({ dryRun: false }),
        }),
      ]);
      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      await userEvent.click(
        within(await findConfirmation()).getByRole('button', {
          name: 'Převést data',
        })
      );

      await screen.findByRole('heading', { name: 'Výsledek převodu' });
      expect(
        screen.getByRole('button', { name: 'Převést data' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Zkontrolovat' })
      ).toBeEnabled();
    });

    it('should save nothing when the user cancels the confirmation', async () => {
      await renderCheckedUpload([]);
      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      await userEvent.click(
        within(await findConfirmation()).getByRole('button', { name: 'Zrušit' })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Výsledek kontroly' })
      ).toBeVisible();
    });

    it('should explain in the confirmation why the migration failed', async () => {
      await renderCheckedUpload([
        mockStartLegacyMigration({
          status: 400,
          errorBody: { error: 'Migrace právě probíhá' },
        }),
      ]);
      await userEvent.click(
        screen.getByRole('button', { name: 'Převést data' })
      );

      await userEvent.click(
        within(await findConfirmation()).getByRole('button', {
          name: 'Převést data',
        })
      );

      expect(await screen.findByText('Převod se nezdařil')).toBeVisible();
      expect(screen.getByText('Migrace právě probíhá')).toBeVisible();
      expect(
        screen.getByRole('dialog', { name: 'Převést data' })
      ).toBeVisible();
    });
  });
});

function renderUpload(mocks: Array<HttpHandler>): void {
  renderWithProviders(<MigrationUploadContainer />, { mocks });
}

function findConfirmation(): Promise<HTMLElement> {
  return screen.findByRole('dialog', { name: 'Převést data' });
}

async function renderCheckedUpload(mocks: Array<HttpHandler>): Promise<void> {
  renderUpload([
    mockStartLegacyMigration({
      result: mockRunWithIssues({ dryRun: true, sourceFiles: ['data.sql'] }),
    }),
    ...mocks,
  ]);
  await userEvent.upload(await screen.findByLabelText(DROP_LABEL), [
    new File(['INSERT INTO Pacient'], 'data.sql'),
  ]);
  await userEvent.click(screen.getByRole('button', { name: 'Zkontrolovat' }));
  await screen.findByRole('heading', { name: 'Výsledek kontroly' });
}
