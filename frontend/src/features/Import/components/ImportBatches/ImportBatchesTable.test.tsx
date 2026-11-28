import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportDavka } from '../../../../api/import';
import { mockImportDavka } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getCellTexts, getTableRows } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { ImportBatchesTable } from './ImportBatchesTable';

type TableOverrides = Partial<React.ComponentProps<typeof ImportBatchesTable>>;

describe('ImportBatchesTable', () => {
  it('should name the table and show every column', async () => {
    renderTable([mockImportDavka()]);

    const table = await screen.findByRole('grid', { name: 'Přijaté dávky' });

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Přijato',
      'Zdroj',
      'Typ',
      'Dávka / soubor',
      'Stav',
      'Záznamy',
      'Čeká',
      'Chyba / soubor',
      'Akce',
    ]);
  });

  it('should show the state and the counters of a batch', async () => {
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

    expect(await findCells()).toEqual([
      '15.01.2026 11:30',
      'CSV',
      'CSV',
      'pacienti.csv',
      'Částečně s chybou',
      '6 celkem · 3 nových · 1 aktualiz. · 1 již zprac. · 1 chyb',
      '4',
      '1 z 6 záznamů obsahuje chybu — Ponechán ve vstupní složce',
      'Načíst znovu',
    ]);
  });

  it.each([
    ['Prijato', 'Přijato'],
    ['CastecneChyba', 'Částečně s chybou'],
    ['Chyba', 'Chyba'],
  ] as const)(
    'should show a batch in the state "%s" as "%s"',
    async (stav, label) => {
      renderTable([mockImportDavka({ stav })]);

      expect((await findCells())[4]).toBe(label);
    }
  );

  it.each([
    [{ chyba: 'Soubor nemá hlavičku' }, 'Soubor nemá hlavičku'],
    [{ souborAkce: 'Přesunut do archivu' }, 'Přesunut do archivu'],
    [{}, '–'],
  ])(
    'should show the error and the file note of %o as "%s"',
    async (details, text) => {
      renderTable([mockImportDavka(details)]);

      expect((await findCells())[7]).toBe(text);
    }
  );

  it('should say that no batch has arrived yet', async () => {
    renderTable([]);

    expect(
      await screen.findByText('Zatím nebyly přijaty žádné dávky')
    ).toBeVisible();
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
        await screen.findByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      );

      expect(onReload).toHaveBeenCalledWith(failed);
    });

    it('should not be offered for a batch that was read without errors', async () => {
      renderTable([
        mockImportDavka({
          typ: 'CSV',
          davkaID: 'pacienti.csv',
          stav: 'Prijato',
        }),
      ]);
      await screen.findByText('pacienti.csv');

      expect(
        screen.queryByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      ).not.toBeInTheDocument();
    });

    it('should not be offered for a batch that arrived through the API', async () => {
      renderTable([
        mockImportDavka({ typ: 'API', davkaID: 'API-1', stav: 'Chyba' }),
      ]);
      await screen.findByText('API-1');

      expect(
        screen.queryByRole('button', { name: 'Načíst znovu dávku API-1' })
      ).not.toBeInTheDocument();
    });

    it('should be offered only for the newest batch of a file', async () => {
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
        await screen.findAllByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      ).toHaveLength(1);
    });

    it('should be blocked while another re-read is being scheduled', async () => {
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
        await screen.findByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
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
      isReloading={false}
      onReload={vi.fn()}
      {...overrides}
    />
  );
}

async function findCells(): Promise<Array<string>> {
  const [row] = getTableRows(
    await screen.findByRole('grid', { name: 'Přijaté dávky' })
  );
  return row ? getCellTexts(row) : [];
}
