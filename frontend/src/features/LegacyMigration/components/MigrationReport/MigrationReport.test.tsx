import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import {
  mockLegacyMigrationIssue,
  mockLegacyMigrationRun,
} from '../../../../test/mocks/legacyMigration';
import { renderWithProviders } from '../../../../test/renderWithProviders';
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
  ] as const)('should show the status "%s" as "%s"', (status, label) => {
    renderReport(mockLegacyMigrationRun({ status }));

    expect(
      within(screen.getByRole('group', { name: 'Stav migrace' })).getByText(
        label
      )
    ).toBeVisible();
  });

  it('should mark a check that saved nothing', () => {
    renderReport(mockLegacyMigrationRun({ dryRun: true }));

    expect(screen.getByText('Kontrola bez uložení')).toBeVisible();
  });

  it('should not mark a run that saved the data', () => {
    renderReport(mockLegacyMigrationRun({ dryRun: false }));

    expect(screen.queryByText('Kontrola bez uložení')).not.toBeInTheDocument();
  });

  describe('when the run failed', () => {
    it('should show the reason and nothing else', () => {
      renderReport(
        mockLegacyMigrationRun({
          status: 'Failed',
          entities: [],
          issues: [],
          errorMessage: 'Soubor fake.accdb nelze přečíst jako databázi Access',
        })
      );

      expect(screen.getByText('Soubory se nepodařilo zpracovat')).toBeVisible();
      expect(
        screen.getByText('Soubor fake.accdb nelze přečíst jako databázi Access')
      ).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(
        screen.queryByText('V datech nebyly nalezeny žádné problémy.')
      ).not.toBeInTheDocument();
    });
  });

  describe('counters', () => {
    it('should show what happened to every kind of record, with the total', () => {
      renderReport(mockRunWithIssues());

      expect(getRows('Převedené záznamy')).toEqual([
        ['Pacienti', '118', '2', '1', '113', '2'],
        ['Série', '119', '3', '22', '90', '4'],
        ['Celkem', '237', '5', '23', '203', '6'],
      ]);
    });

    it('should name every counter', () => {
      renderReport(mockRunWithIssues());

      expect(
        within(screen.getByRole('table', { name: 'Převedené záznamy' }))
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual([
        'Záznamy',
        'Načteno',
        'Vytvořeno',
        'Aktualizováno',
        'Beze změny',
        'Přeskočeno',
      ]);
    });
  });

  describe('issues', () => {
    it('should say that the data has no problems', () => {
      renderReport(mockLegacyMigrationRun({ status: 'Completed', issues: [] }));

      expect(
        screen.getByText('V datech nebyly nalezeny žádné problémy.')
      ).toBeVisible();
      expect(
        screen.queryByRole('table', { name: 'Problémy v datech' })
      ).not.toBeInTheDocument();
    });

    it('should list every issue with its severity, record, legacy id, kind and message', () => {
      renderReport(mockRunWithIssues());

      expect(screen.getByText('3 problémy')).toBeVisible();
      expect(getRows('Problémy v datech')).toEqual([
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
    });

    it('should show the source table of an issue that belongs to no record', () => {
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

      expect(getRows('Problémy v datech')).toEqual([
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
      it('should offer a filter with the number of each', () => {
        renderReport(mockRunWithIssues());

        expect(screen.getByRole('tab', { name: 'Vše (3)' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
        expect(screen.getByRole('tab', { name: 'Chyby (2)' })).toBeVisible();
        expect(screen.getByRole('tab', { name: 'Varování (1)' })).toBeVisible();
      });

      it.each([
        ['Chyby (2)', ['Chyba', 'Chyba']],
        ['Varování (1)', ['Varování']],
      ])('should show only "%s" on request', async (filter, severities) => {
        renderReport(mockRunWithIssues());

        await userEvent.click(screen.getByRole('tab', { name: filter }));

        expect(getRows('Problémy v datech').map((cells) => cells[0])).toEqual(
          severities
        );
      });
    });

    describe('when the data has issues of one severity only', () => {
      it('should not offer the filter', () => {
        renderReport(
          mockLegacyMigrationRun({ issues: mockLegacyMigrationIssues(2) })
        );

        expect(screen.queryByRole('tab')).not.toBeInTheDocument();
      });
    });

    describe('when there are more issues than fit on a page', () => {
      it('should show the first twenty and the rest on the next page', async () => {
        renderReport(
          mockLegacyMigrationRun({ issues: mockLegacyMigrationIssues(23) })
        );

        expect(getRows('Problémy v datech')).toHaveLength(20);

        await userEvent.click(
          screen.getByRole('button', { name: 'Další stránka' })
        );

        expect(getRows('Problémy v datech')).toHaveLength(3);
        expect(screen.getByText('Problém záznamu 23')).toBeVisible();
      });
    });

    describe('when all the issues fit on a page', () => {
      it('should not show the pagination', () => {
        renderReport(mockRunWithIssues());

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

function getRows(tableName: string): Array<Array<string | null>> {
  return within(screen.getByRole('table', { name: tableName }))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    );
}
