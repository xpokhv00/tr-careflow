import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportZaznam } from '../../../../api/import';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  sortTable,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { mockImportZaznamy } from '../../test/mocks/importPage';
import { ImportHistoryTable } from './ImportHistoryTable';

type TableOverrides = Partial<React.ComponentProps<typeof ImportHistoryTable>>;

describe('ImportHistoryTable', () => {
  it('should name the table and show every column', async () => {
    renderTable([mockImportZaznam()]);

    const table = await screen.findByRole('grid', { name: 'Historie záznamů' });

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Stav',
      'RČ',
      'Pacient',
      'Kurz',
      'CT Sim',
      'Výsledek / chyba',
      'Zdroj',
      'Dávka',
      'Přijato',
      'Zpracováno',
      'Zpracoval',
    ]);
  });

  it('should show the values of a processed record', async () => {
    renderTable([
      mockImportZaznam({
        stav: 'Zpracovano',
        rodneCislo: '9001011234',
        lastName: 'Testová',
        firstName: 'Eva',
        courseId: 'C2.1',
        ctSimDatum: '2026-09-17',
        vysledek: 'Založen pacient a série C2.',
        zdroj: 'CSV',
        davkaID: 'pacienti.csv',
        prijatoDatumCas: '2026-01-15T10:30:00',
        zpracovanoDatumCas: '2026-01-15T12:05:00',
        zpracovalKym: 'fyzik1',
        serieID: 9,
      }),
    ]);

    expect(await findCells('Testová Eva')).toEqual([
      'Zpracováno',
      '9001011234',
      'Testová Eva',
      'C2.1',
      '17.09.2026',
      'Založen pacient a série C2.',
      'CSV',
      'pacienti.csv',
      '15.01.2026 11:30',
      '15.01.2026 13:05',
      'fyzik1',
    ]);
  });

  it('should show a dash for every value a waiting record does not have yet', async () => {
    renderTable([mockImportZaznam({ lastName: 'Svoboda', stav: 'Prijato' })]);

    const cells = await findCells('Svoboda Petr');

    expect(cells[0]).toBe('Čeká na potvrzení');
    expect([cells[4], cells[5], cells[9], cells[10]]).toEqual([
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it.each([
    ['Prijato', 'Čeká na potvrzení'],
    ['Zpracovano', 'Zpracováno'],
    ['Duplicita', 'Duplicita'],
    ['Zamitnuto', 'Zamítnuto'],
    ['Chyba', 'Chyba'],
  ] as const)(
    'should show a record in the state "%s" as "%s"',
    async (stav, label) => {
      renderTable([mockImportZaznam({ lastName: 'Svoboda', stav })]);

      expect((await findCells('Svoboda Petr'))[0]).toBe(label);
    }
  );

  it('should say there are no records when the list is empty', async () => {
    renderTable([]);

    expect(await screen.findByText('Žádné záznamy')).toBeVisible();
  });

  describe('when a record has a series', () => {
    it('should ask to open the series when the user clicks the row', async () => {
      const onOpenSerie = vi.fn();
      renderTable(
        [mockImportZaznam({ rodneCislo: '9001011234', serieID: 9 })],
        { onOpenSerie }
      );

      await userEvent.click(await screen.findByText('9001011234'));

      expect(onOpenSerie).toHaveBeenCalledWith(9);
    });
  });

  describe('when a record has no series', () => {
    it('should not react to a click', async () => {
      const onOpenSerie = vi.fn();
      renderTable([mockImportZaznam({ rodneCislo: '9001011234' })], {
        onOpenSerie,
      });

      await userEvent.click(await screen.findByText('9001011234'));

      expect(onOpenSerie).not.toHaveBeenCalled();
    });
  });

  describe('when there are many records', () => {
    it('should keep every record in the table', async () => {
      renderTable(mockImportZaznamy(25));

      const table = await screen.findByRole('grid', {
        name: 'Historie záznamů',
      });

      expect(getTableRows(table)).toHaveLength(25);
    });

    it('should sort all the records by the chosen column', async () => {
      renderTable(mockImportZaznamy(25));
      const table = await screen.findByRole('grid', {
        name: 'Historie záznamů',
      });

      await sortTable(table, 'Pacient', 'Sestupné třídění');

      expect(
        getTableRows(table)
          .slice(0, 2)
          .map((row) => getCellTexts(row)[2])
      ).toEqual(['Pacient25 Jan', 'Pacient24 Jan']);
    });
  });

  describe('when the user sorts by a date', () => {
    it('should order the records by the date, not by its Czech text', async () => {
      renderTable([
        mockImportZaznam({
          importZaznamID: 1,
          lastName: 'Březnový',
          ctSimDatum: '2026-03-20',
        }),
        mockImportZaznam({
          importZaznamID: 2,
          lastName: 'Lednový',
          ctSimDatum: '2026-01-25',
        }),
        mockImportZaznam({
          importZaznamID: 3,
          lastName: 'Loňský',
          ctSimDatum: '2025-12-31',
        }),
      ]);
      const table = await screen.findByRole('grid', {
        name: 'Historie záznamů',
      });

      await sortTable(table, 'CT Sim', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[4])).toEqual([
        '31.12.2025',
        '25.01.2026',
        '20.03.2026',
      ]);
    });
  });
});

function renderTable(
  zaznamy: Array<ImportZaznam>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <ImportHistoryTable
      zaznamy={zaznamy}
      onOpenSerie={vi.fn()}
      {...overrides}
    />
  );
}

async function findCells(rowName: string): Promise<Array<string>> {
  const table = await screen.findByRole('grid', { name: 'Historie záznamů' });
  return getCellTexts(
    within(table).getByRole('row', { name: new RegExp(rowName) })
  );
}
