import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetImportZaznamy,
  mockImportZaznam,
} from '../../../../test/mocks/import';
import { mockPagedResult } from '../../../../test/mocks/paging';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { ImportHistoryContainer } from './ImportHistoryContainer';

describe('ImportHistoryContainer', () => {
  it('should load the records in every state', async () => {
    const onRequest = vi.fn();
    renderHistory([
      mockGetImportZaznamy({
        result: mockPagedResult([
          mockImportZaznam({ lastName: 'Svoboda', stav: 'Zamitnuto' }),
        ]),
        onRequest,
      }),
    ]);

    expect(await screen.findByText('Svoboda Petr')).toBeVisible();
    expect(screen.getByRole('cell', { name: 'Zamítnuto' })).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({
      query: { pageSize: '500' },
      body: undefined,
    });
  });

  it('should offer every record state in the filter', () => {
    renderHistory([mockGetImportZaznamy()]);

    expect(
      within(screen.getByRole('combobox', { name: 'Stav' }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual([
      'Vše',
      'Čeká na potvrzení',
      'Zpracováno',
      'Duplicita',
      'Zamítnuto',
      'Chyba',
    ]);
  });

  it('should explain that the records could not be loaded', async () => {
    renderHistory([mockGetImportZaznamy({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user filters by a state', () => {
    it('should load only the records in that state', async () => {
      const onRequest = vi.fn();
      renderHistory([
        mockGetImportZaznamy(),
        mockGetImportZaznamy({
          stav: 'Chyba',
          result: mockPagedResult([
            mockImportZaznam({
              lastName: 'Chybný',
              firstName: 'Karel',
              stav: 'Chyba',
              vysledek: 'patientId musí mít 10 číslic',
            }),
          ]),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Stav' }),
        'Chyba'
      );

      expect(await screen.findByText('Chybný Karel')).toBeVisible();
      expect(screen.getByText('patientId musí mít 10 číslic')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { stav: 'Chyba', pageSize: '500' },
        body: undefined,
      });
    });
  });

  describe('when the user clicks a record with a series', () => {
    it('should open that series', async () => {
      renderHistory([
        mockGetImportZaznamy({
          result: mockPagedResult([
            mockImportZaznam({
              rodneCislo: '9001011234',
              stav: 'Zpracovano',
              serieID: 9,
            }),
          ]),
        }),
      ]);

      await userEvent.click(await screen.findByText('9001011234'));

      expect(screen.getByText('Detail série 9')).toBeVisible();
    });
  });
});

function renderHistory(mocks: Array<HttpHandler>): void {
  renderWithProviders(
    <Routes>
      <Route path="/import" element={<ImportHistoryContainer />} />
      <Route path="/serie/9" element={<p>Detail série 9</p>} />
    </Routes>,
    { route: '/import', mocks }
  );
}
