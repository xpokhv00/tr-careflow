import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetImportDavky,
  mockImportDavka,
  mockNacistDavkuZnovu,
} from '../../../../test/mocks/import';
import { mockPagedResult } from '../../../../test/mocks/paging';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { ImportBatchesContainer } from './ImportBatchesContainer';

describe('ImportBatchesContainer', () => {
  const failed = mockImportDavka({
    importDavkaID: 3,
    typ: 'CSV',
    davkaID: 'pacienti.csv',
    stav: 'Chyba',
    chyba: 'Soubor nemá hlavičku',
  });

  it('should explain how CSV files are read and load the batches', async () => {
    const onRequest = vi.fn();
    renderBatches([
      mockGetImportDavky({ result: mockPagedResult([failed]), onRequest }),
    ]);

    expect(screen.getByText('Automatické načítání CSV')).toBeVisible();
    expect(await screen.findByText('pacienti.csv')).toBeVisible();
    expect(screen.getByText('Soubor nemá hlavičku')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({
      query: { pageSize: '200' },
      body: undefined,
    });
  });

  it('should explain that the batches could not be loaded', async () => {
    renderBatches([mockGetImportDavky({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user asks to read a failed file again', () => {
    it('should schedule the re-read, confirm it and reload the batches', async () => {
      const onRequest = vi.fn();
      renderBatches([
        mockGetImportDavky({ result: mockPagedResult([failed]) }),
        mockNacistDavkuZnovu({ result: failed, onRequest }),
        mockGetImportDavky({
          result: mockPagedResult([
            { ...failed, souborAkce: 'Naplánováno opakované načtení' },
          ]),
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      );

      expect(
        await screen.findByText(
          'Soubor bude znovu načten při příští kontrole složky.'
        )
      ).toBeVisible();
      expect(screen.getByText('Naplánováno opakované načtení')).toBeVisible();
      expect(onRequest).toHaveBeenCalledOnce();
    });

    it('should explain that the re-read could not be scheduled', async () => {
      renderBatches([
        mockGetImportDavky({ result: mockPagedResult([failed]) }),
        mockNacistDavkuZnovu({ result: failed, status: 500 }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Načíst znovu dávku pacienti.csv',
        })
      );

      expect(
        await screen.findByText('Opakované načtení se nepodařilo naplánovat')
      ).toBeVisible();
    });
  });
});

function renderBatches(mocks: Array<HttpHandler>): void {
  renderWithProviders(<ImportBatchesContainer />, { mocks });
}
