import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportZaznam } from '../../../../api/import';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockImportZaznamy } from '../../test/mocks/importPage';
import { ImportHistoryTable } from './ImportHistoryTable';

type TableOverrides = Partial<React.ComponentProps<typeof ImportHistoryTable>>;

describe('ImportHistoryTable', () => {
  it('should show the title, the total number of records and every column', () => {
    renderTable([mockImportZaznam()], { totalCount: 734 });

    expect(
      screen.getByRole('heading', { name: 'Historie záznamů' })
    ).toBeVisible();
    expect(screen.getByText('734 záznamů')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('Stav'),
      expect.stringContaining('RČ'),
      expect.stringContaining('Pacient'),
      expect.stringContaining('Kurz'),
      expect.stringContaining('CT Sim'),
      expect.stringContaining('Výsledek / chyba'),
      expect.stringContaining('Zdroj'),
      expect.stringContaining('Dávka'),
      expect.stringContaining('Přijato'),
      expect.stringContaining('Zpracováno'),
      expect.stringContaining('Zpracoval'),
    ]);
  });

  it('should show the values of a processed record', () => {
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

    expect(getCells('Testová Eva')).toEqual([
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

  it('should show a dash for every value a waiting record does not have yet', () => {
    renderTable([mockImportZaznam({ lastName: 'Svoboda', stav: 'Prijato' })]);

    const cells = getCells('Svoboda Petr');

    expect(cells[0]).toBe('Čeká na potvrzení');
    expect([cells[4], cells[5], cells[9], cells[10]]).toEqual([
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it('should say there are no records when the list is empty', () => {
    renderTable([]);

    expect(screen.getByText('Žádné záznamy')).toBeVisible();
  });

  describe('when a record has a series', () => {
    it('should link its course to the series', () => {
      renderTable([mockImportZaznam({ courseId: 'C2.1', serieID: 9 })]);

      expect(
        screen.getByRole('link', { name: 'Otevřít sérii kurzu C2.1' })
      ).toHaveAttribute('href', '/serie/9');
    });

    it('should ask to open the series when the user clicks the row', async () => {
      const onOpenSerie = vi.fn();
      renderTable(
        [mockImportZaznam({ rodneCislo: '9001011234', serieID: 9 })],
        { onOpenSerie }
      );

      await userEvent.click(screen.getByText('9001011234'));

      expect(onOpenSerie).toHaveBeenCalledWith(9);
    });
  });

  describe('when a record has no series', () => {
    it('should neither link the course nor react to a click', async () => {
      const onOpenSerie = vi.fn();
      renderTable([mockImportZaznam({ rodneCislo: '9001011234' })], {
        onOpenSerie,
      });

      await userEvent.click(screen.getByText('9001011234'));

      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(onOpenSerie).not.toHaveBeenCalled();
    });
  });

  describe('when there are more records than fit on a page', () => {
    it('should show the first twenty', () => {
      renderTable(mockImportZaznamy(25));

      expect(screen.getAllByRole('row').slice(1)).toHaveLength(20);
      expect(screen.getByText('1–20 z 25 záznamů')).toBeVisible();
    });

    it('should show the rest on the next page', async () => {
      renderTable(mockImportZaznamy(25));

      await userEvent.click(
        screen.getByRole('button', { name: 'Další stránka' })
      );

      expect(screen.getAllByRole('row').slice(1)).toHaveLength(5);
      expect(screen.getByText('Pacient25 Jan')).toBeVisible();
    });

    it('should sort all the records, not only the visible page', async () => {
      renderTable(mockImportZaznamy(25));

      await userEvent.click(screen.getByRole('button', { name: 'Pacient' }));
      await userEvent.click(screen.getByRole('button', { name: 'Pacient' }));

      expect(
        within(screen.getAllByRole('row')[1] ?? document.body).getByText(
          'Pacient25 Jan'
        )
      ).toBeVisible();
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
      totalCount={zaznamy.length}
      onOpenSerie={vi.fn()}
      {...overrides}
    />
  );
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
