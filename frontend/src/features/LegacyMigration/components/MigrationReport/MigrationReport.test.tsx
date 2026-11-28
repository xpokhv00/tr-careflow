import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import {
  mockLegacyMigrationIssue,
  mockLegacyMigrationRun,
} from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  getText,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import {
  mockLegacyMigrationIssues,
  mockRunWithIssues,
} from '../../test/mocks/migrationRuns';
import { MigrationReport } from './MigrationReport';

describe('MigrationReport', () => {
  it.each([
    ['Completed', 'Dokončeno'],
    ['CompletedWithIssues', 'Dokončeno s problémy'],
    ['Failed', 'Selhalo'],
  ] as const)('should show the status "%s" as "%s"', async (status, label) => {
    renderReport(mockLegacyMigrationRun({ status }));

    expect(
      within(
        await screen.findByRole('group', { name: 'Stav migrace' })
      ).getByText(label)
    ).toBeVisible();
  });

  it('should mark a check that saved nothing', async () => {
    renderReport(mockLegacyMigrationRun({ dryRun: true }));

    expect(await screen.findByText('Kontrola bez uložení')).toBeVisible();
  });

  it('should not mark a run that saved the data', async () => {
    renderReport(mockLegacyMigrationRun({ dryRun: false }));
    await screen.findByRole('group', { name: 'Stav migrace' });

    expect(screen.queryByText('Kontrola bez uložení')).not.toBeInTheDocument();
  });

  describe('when the run failed', () => {
    it('should show the reason and nothing else', async () => {
      renderReport(
        mockLegacyMigrationRun({
          status: 'Failed',
          entities: [],
          issues: [],
          errorMessage: 'Soubor fake.accdb nelze přečíst jako databázi Access',
        })
      );

      expect(
        await screen.findByText('Soubory se nepodařilo zpracovat')
      ).toBeVisible();
      expect(
        screen.getByText('Soubor fake.accdb nelze přečíst jako databázi Access')
      ).toBeVisible();
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      expect(
        screen.queryByText('V datech nebyly nalezeny žádné problémy.')
      ).not.toBeInTheDocument();
    });
  });

  describe('counters', () => {
    it('should show what happened to every kind of record, with the total', async () => {
      renderReport(mockRunWithIssues());

      expect(await getRows('Převedené záznamy')).toEqual([
        ['Pacienti', '118', '2', '1', '113', '2'],
        ['Série', '119', '3', '22', '90', '4'],
        ['Celkem', '237', '5', '23', '203', '6'],
      ]);
    });

    it('should title and name every counter', async () => {
      renderReport(mockRunWithIssues());

      expect(
        within(await screen.findByRole('grid', { name: 'Převedené záznamy' }))
          .getAllByRole('columnheader')
          .map(getText)
      ).toEqual([
        'Záznamy',
        'Načteno',
        'Vytvořeno',
        'Aktualizováno',
        'Beze změny',
        'Přeskočeno',
      ]);
      expect(
        screen.getByRole('heading', { name: 'Převedené záznamy' })
      ).toBeVisible();
    });
  });

  describe('issues', () => {
    it('should say that the data has no problems', async () => {
      renderReport(mockLegacyMigrationRun({ status: 'Completed', issues: [] }));

      expect(
        await screen.findByText('V datech nebyly nalezeny žádné problémy.')
      ).toBeVisible();
      expect(
        screen.queryByRole('grid', { name: 'Problémy v datech' })
      ).not.toBeInTheDocument();
    });

    it('should list every issue with its severity, record, legacy id, kind and message', async () => {
      renderReport(mockRunWithIssues());

      expect(await getRows('Problémy v datech')).toEqual([
        [
          'Varování',
          'Pacient',
          '38503',
          'Rozdílné jméno pacienta',
          'Pacient je v záznamu 38503 veden jako Test Test.',
        ],
        [
          'Chyba',
          'Pacient',
          '38502',
          'Neplatné rodné číslo',
          "Rodné číslo '111111' nemá 10 číslic.",
        ],
        [
          'Chyba',
          'Série',
          '38504',
          'Chybí nadřazený záznam',
          'Série C1 odkazuje na pacienta 38504, který nebyl převeden.',
        ],
      ]);
      expect(
        screen.getByRole('heading', { name: 'Problémy v datech' })
      ).toBeVisible();
      expect(screen.getByText('3 problémy')).toBeVisible();
    });

    it('should show the source table of an issue that belongs to no record', async () => {
      renderReport(
        mockLegacyMigrationRun({
          issues: [
            mockLegacyMigrationIssue({
              severity: 'Warning',
              code: 'UnknownTable',
              entity: 'TBL_Archiv',
              legacyId: undefined,
              message: 'Tabulku TBL_Archiv migrace nezná.',
            }),
          ],
        })
      );

      expect(await getRows('Problémy v datech')).toEqual([
        [
          'Varování',
          'Tabulka TBL_Archiv',
          '–',
          'Neznámá tabulka',
          'Tabulku TBL_Archiv migrace nezná.',
        ],
      ]);
    });

    describe('when the data has both errors and warnings', () => {
      it('should offer a filter with the number of each', async () => {
        renderReport(mockRunWithIssues());

        expect(
          await screen.findByRole('listbox', { name: 'Filtr závažnosti' })
        ).toBeVisible();
        expect(screen.getByRole('option', { name: 'Vše (3)' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
        expect(screen.getByRole('option', { name: 'Chyby (2)' })).toBeVisible();
        expect(
          screen.getByRole('option', { name: 'Varování (1)' })
        ).toBeVisible();
      });

      it.each([
        ['Chyby (2)', ['Chyba', 'Chyba']],
        ['Varování (1)', ['Varování']],
      ])('should show only "%s" on request', async (filter, severities) => {
        renderReport(mockRunWithIssues());

        await userEvent.click(
          await screen.findByRole('option', { name: filter })
        );

        expect(
          (await getRows('Problémy v datech')).map(([severity]) => severity)
        ).toEqual(severities);
      });

      it('should show every issue again on request', async () => {
        renderReport(mockRunWithIssues());
        await userEvent.click(
          await screen.findByRole('option', { name: 'Chyby (2)' })
        );

        await userEvent.click(screen.getByRole('option', { name: 'Vše (3)' }));

        expect(await getRows('Problémy v datech')).toHaveLength(3);
      });
    });

    describe('when the data has issues of one severity only', () => {
      it('should not offer the filter', async () => {
        renderReport(
          mockLegacyMigrationRun({ issues: mockLegacyMigrationIssues(2) })
        );
        await screen.findByRole('grid', { name: 'Problémy v datech' });

        expect(screen.queryByRole('option')).not.toBeInTheDocument();
      });
    });

    describe('when there are more issues than fit on a page', () => {
      it('should show the first twenty and the rest on the next page', async () => {
        renderReport(
          mockLegacyMigrationRun({ issues: mockLegacyMigrationIssues(23) })
        );

        expect(await getRows('Problémy v datech')).toHaveLength(20);

        await userEvent.click(
          screen.getByRole('button', { name: 'Další stránka' })
        );

        expect(await getRows('Problémy v datech')).toHaveLength(3);
        expect(screen.getByText('Problém záznamu 23')).toBeVisible();
      });
    });

    describe('when all the issues fit on a page', () => {
      it('should not show the pagination', async () => {
        renderReport(mockRunWithIssues());
        await screen.findByRole('grid', { name: 'Problémy v datech' });

        expect(
          screen.queryByRole('button', { name: 'Další stránka' })
        ).not.toBeInTheDocument();
      });
    });
  });
});

function renderReport(run: LegacyMigrationRun): void {
  renderWithProviders(<MigrationReport run={run} />);
}

async function getRows(tableName: string): Promise<Array<Array<string>>> {
  return getTableRows(await screen.findByRole('grid', { name: tableName })).map(
    getCellTexts
  );
}
