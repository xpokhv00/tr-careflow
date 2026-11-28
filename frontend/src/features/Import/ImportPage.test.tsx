import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockImportDavka, mockImportZaznam } from '../../test/mocks/import';
import { renderWithProviders } from '../../test/renderWithProviders';
import { screen } from '../../test/ui5/screen';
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
      await screen.findByRole('heading', { name: 'Import pacientů' })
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
      await screen.findByRole('grid', { name: 'Záznamy ke zpracování' })
    ).toBeVisible();
    expect(
      screen.queryByRole('grid', { name: 'Historie záznamů' })
    ).not.toBeInTheDocument();
  });

  describe('when the user opens the history of records', () => {
    it('should show the records in every state instead of the records to process', async () => {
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
        await screen.findByRole('tab', { name: 'Historie záznamů' })
      );

      expect(
        await screen.findByRole('grid', { name: 'Historie záznamů' })
      ).toBeVisible();
      expect(screen.getByText('Zamítnutý Petr')).toBeVisible();
      expect(
        screen.queryByRole('grid', { name: 'Záznamy ke zpracování' })
      ).not.toBeInTheDocument();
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

      await userEvent.click(
        await screen.findByRole('tab', { name: 'Přijaté dávky' })
      );

      expect(await screen.findByText('pacienti.csv')).toBeVisible();
      expect(screen.getByRole('grid', { name: 'Přijaté dávky' })).toBeVisible();
    });
  });
});
