import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockImportDavka, mockImportZaznam } from '../../test/mocks/import';
import { renderWithProviders } from '../../test/renderWithProviders';
import { ImportPage } from './ImportPage';
import { mockImportPageRequests } from './test/mocks/importPage';

describe('ImportPage', () => {
  const pending = [
    mockImportZaznam({ importZaznamID: 1, lastName: 'Svoboda' }),
    mockImportZaznam({ importZaznamID: 2, lastName: 'Černá' }),
  ];

  it('should explain the import and open the records to process with their number', async () => {
    renderWithProviders(<ImportPage />, {
      mocks: mockImportPageRequests({ pending }),
    });

    expect(
      screen.getByRole('heading', { name: 'Import pacientů' })
    ).toBeVisible();
    expect(
      screen.getByText(
        'Pacienti a série přijaté z externích systémů (API a CSV složka). Nic se nezaloží bez potvrzení obsluhou.'
      )
    ).toBeVisible();
    expect(
      await screen.findByRole('tab', { name: 'Ke zpracování (2)' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('table', { name: 'Záznamy ke zpracování' })
    ).toBeVisible();
  });

  describe('when the user opens the history of records', () => {
    it('should show the records in every state', async () => {
      renderWithProviders(<ImportPage />, {
        mocks: mockImportPageRequests({
          pending,
          history: [
            mockImportZaznam({
              importZaznamID: 3,
              lastName: 'Zamítnutý',
              stav: 'Zamitnuto',
            }),
          ],
        }),
      });

      await userEvent.click(
        screen.getByRole('tab', { name: 'Historie záznamů' })
      );

      expect(
        screen.getByRole('table', { name: 'Historie záznamů' })
      ).toBeVisible();
      expect(await screen.findByText('Zamítnutý Petr')).toBeVisible();
    });
  });

  describe('when the user opens the received batches', () => {
    it('should show the batches', async () => {
      renderWithProviders(<ImportPage />, {
        mocks: mockImportPageRequests({
          pending,
          davky: [mockImportDavka({ davkaID: 'pacienti.csv' })],
        }),
      });

      await userEvent.click(screen.getByRole('tab', { name: 'Přijaté dávky' }));

      expect(await screen.findByText('pacienti.csv')).toBeVisible();
    });
  });
});
