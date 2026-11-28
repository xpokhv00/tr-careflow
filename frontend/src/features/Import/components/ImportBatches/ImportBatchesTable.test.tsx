import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportDavka } from '../../../../api/import';
import { mockImportDavka } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { ImportBatchesTable } from './ImportBatchesTable';

type TableOverrides = Partial<React.ComponentProps<typeof ImportBatchesTable>>;

describe('ImportBatchesTable', () => {
  it('should show the title, the number of batches and every column', () => {
    renderTable([mockImportDavka()], { totalCount: 3 });

    expect(
      screen.getByRole('heading', { name: 'Přijaté dávky' })
    ).toBeVisible();
    expect(screen.getByText('3 dávky')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('Přijato'),
      expect.stringContaining('Zdroj'),
      expect.stringContaining('Typ'),
      expect.stringContaining('Dávka / soubor'),
      expect.stringContaining('Stav'),
      expect.stringContaining('Záznamů'),
      expect.stringContaining('Nových'),
      expect.stringContaining('Aktualizovaných'),
      expect.stringContaining('Již zpracovaných'),
      expect.stringContaining('Chybných'),
      expect.stringContaining('Čeká'),
      expect.stringContaining('Chyba / soubor'),
      'Akce',
    ]);
  });

  it('should show the state and the counters of a batch', () => {
    renderTable([
      mockImportDavka({
        zdroj: 'CSV',
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        prijatoDatumCas: '2026-01-15T10:30:00',
        stav: 'CastecneChyba',
        pocetZaznamu: 6,
        pocetNovych: 3,
        pocetAktualizovanych: 1,
        pocetIgnorovanych: 1,
        pocetChyb: 1,
        pocetCekajicich: 4,
        chyba: '1 z 6 záznamů obsahuje chybu',
        souborAkce: 'Ponechán ve vstupní složce',
      }),
    ]);

    expect(getCells('pacienti.csv').slice(0, 12)).toEqual([
      '15.01.2026 11:30',
      'CSV',
      'CSV',
      'pacienti.csv',
      'Částečně s chybou',
      '6',
      '3',
      '1',
      '1',
      '1',
      '4',
      '1 z 6 záznamů obsahuje chybuPonechán ve vstupní složce',
    ]);
  });

  it('should show a dash when a batch has neither an error nor a file note', () => {
    renderTable([mockImportDavka({ davkaID: 'API-1' })]);

    expect(getCells('API-1')[11]).toBe('–');
  });

  it('should say that no batch has arrived yet', () => {
    renderTable([]);

    expect(screen.getByText('Zatím nebyly přijaty žádné dávky')).toBeVisible();
  });

  describe('re-reading a batch', () => {
    it('should be offered for a CSV file that was read with errors', async () => {
      const onReload = vi.fn();
      const failed = mockImportDavka({
        importDavkaID: 3,
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        stav: 'Chyba',
      });
      renderTable([failed], { onReload });

      await userEvent.click(
        screen.getByRole('button', { name: 'Načíst znovu dávku pacienti.csv' })
      );

      expect(onReload).toHaveBeenCalledWith(failed);
    });

    it('should not be offered for a batch that was read without errors', () => {
      renderTable([
        mockImportDavka({
          typ: 'CSV',
          davkaID: 'pacienti.csv',
          stav: 'Prijato',
        }),
      ]);

      expect(
        screen.queryByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      ).not.toBeInTheDocument();
    });

    it('should be offered only for the newest batch of a file', () => {
      renderTable([
        mockImportDavka({
          importDavkaID: 3,
          typ: 'CSV',
          davkaID: 'pacienti.csv',
          stav: 'Chyba',
        }),
        mockImportDavka({
          importDavkaID: 2,
          typ: 'CSV',
          davkaID: 'pacienti.csv',
          stav: 'Chyba',
        }),
      ]);

      expect(
        screen.getAllByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      ).toHaveLength(1);
    });

    it('should be blocked while another re-read is being scheduled', () => {
      renderTable(
        [
          mockImportDavka({
            typ: 'CSV',
            davkaID: 'pacienti.csv',
            stav: 'Chyba',
          }),
        ],
        { isReloading: true }
      );

      expect(
        screen.getByRole('button', { name: 'Načíst znovu dávku pacienti.csv' })
      ).toBeDisabled();
    });
  });
});

function renderTable(
  davky: Array<ImportDavka>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <ImportBatchesTable
      davky={davky}
      totalCount={davky.length}
      isReloading={false}
      onReload={vi.fn()}
      {...overrides}
    />
  );
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
