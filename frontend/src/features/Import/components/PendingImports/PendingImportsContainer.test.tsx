import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetImportZaznamy,
  mockImportZaznam,
  mockZamitnoutImport,
  mockZpracovatImport,
} from '../../../../test/mocks/import';
import { mockPagedResult } from '../../../../test/mocks/paging';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getTableRows,
  toggleAllRowsSelection,
  toggleRowSelection,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PendingImportsContainer } from './PendingImportsContainer';

describe('PendingImportsContainer', () => {
  const waiting = mockPagedResult([
    mockImportZaznam({
      importZaznamID: 4,
      lastName: 'Svoboda',
      firstName: 'Petr',
      courseId: 'C1.1',
    }),
    mockImportZaznam({
      importZaznamID: 5,
      lastName: 'Černá',
      firstName: 'Eva',
      courseId: 'C2.1',
    }),
  ]);

  it('should load the records that wait for confirmation', async () => {
    const onRequest = vi.fn();
    renderPending([mockGetImportZaznamy({ result: waiting, onRequest })]);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
    expect(await screen.findByText('Svoboda Petr')).toBeVisible();
    expect(screen.getByText('Černá Eva')).toBeVisible();
    expect(getTableRows(await findTable())).toHaveLength(2);
    expect(onRequest).toHaveBeenCalledWith({
      query: { stav: 'Prijato', pageSize: '500' },
      body: undefined,
    });
  });

  it('should explain that the records could not be loaded', async () => {
    renderPending([mockGetImportZaznamy({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user confirms the selected records', () => {
    it('should send them, show what happened to each and reload the list', async () => {
      const onRequest = vi.fn();
      renderPending([
        mockGetImportZaznamy({ result: waiting }),
        mockZpracovatImport({
          result: [
            {
              importZaznamID: 4,
              stav: 'Zpracovano',
              vysledek: 'Založen pacient a série C1.',
              serieID: 9,
            },
          ],
          onRequest,
        }),
        mockGetImportZaznamy({
          result: mockPagedResult([
            mockImportZaznam({
              importZaznamID: 5,
              lastName: 'Černá',
              firstName: 'Eva',
            }),
          ]),
        }),
      ]);

      await toggleRowSelection(await findRow('Svoboda Petr'));
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (1)' })
      );

      const dialog = await screen.findByRole('dialog', {
        name: 'Výsledek zpracování',
      });
      expect(within(dialog).getByText('Svoboda Petr · C1.1')).toBeVisible();
      expect(
        within(dialog).getByText('Založen pacient a série C1.')
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: { ids: [4] } });
      expect(getTableRows(await findTable())).toHaveLength(1);
      expect(
        screen.getByRole('button', { name: 'Zpracovat vybrané (0)' })
      ).toBeDisabled();
    });

    it('should open the created series from the result', async () => {
      renderPending([
        mockGetImportZaznamy({ result: waiting }),
        mockZpracovatImport({
          result: [{ importZaznamID: 4, stav: 'Zpracovano', serieID: 9 }],
        }),
        mockGetImportZaznamy({ result: mockPagedResult([]) }),
      ]);
      await toggleRowSelection(await findRow('Svoboda Petr'));
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (1)' })
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Otevřít sérii' })
      );

      expect(screen.getByText('Detail série 9')).toBeVisible();
    });

    it('should return to the list when the result is closed', async () => {
      renderPending([
        mockGetImportZaznamy({ result: waiting }),
        mockZpracovatImport({
          result: [{ importZaznamID: 4, stav: 'Zpracovano' }],
        }),
        mockGetImportZaznamy({ result: mockPagedResult([]) }),
      ]);
      await toggleRowSelection(await findRow('Svoboda Petr'));
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (1)' })
      );
      await screen.findByRole('dialog', { name: 'Výsledek zpracování' });

      await userEvent.click(screen.getByRole('button', { name: 'Zavřít' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(
        screen.getByText('Žádné záznamy nečekají na zpracování.')
      ).toBeVisible();
    });

    it('should show the reason of the API when the action fails and keep the selection', async () => {
      renderPending([
        mockGetImportZaznamy({ result: waiting }),
        mockZpracovatImport({
          status: 400,
          errorBody: {
            type: 'ValidationError',
            errors: { Ids: ['Vyberte alespoň jeden záznam'] },
          },
        }),
      ]);
      await toggleRowSelection(await findRow('Svoboda Petr'));

      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (1)' })
      );

      expect(
        await screen.findByText('Akce se nezdařila — zkuste to znovu.')
      ).toBeVisible();
      expect(screen.getByText('Vyberte alespoň jeden záznam')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(
        await screen.findByRole('button', { name: 'Zpracovat vybrané (1)' })
      ).toBeEnabled();
    });
  });

  describe('when the user rejects the selected records', () => {
    it('should send them and list the rejected records', async () => {
      const onRequest = vi.fn();
      renderPending([
        mockGetImportZaznamy({ result: waiting }),
        mockZamitnoutImport({
          result: [
            { importZaznamID: 4, stav: 'Zamitnuto' },
            { importZaznamID: 5, stav: 'Zamitnuto' },
          ],
          onRequest,
        }),
        mockGetImportZaznamy({ result: mockPagedResult([]) }),
      ]);

      await toggleAllRowsSelection(await findTable());
      await userEvent.click(
        screen.getByRole('button', { name: 'Zamítnout vybrané' })
      );

      const dialog = await screen.findByRole('dialog', {
        name: 'Zamítnuté záznamy',
      });
      expect(within(dialog).getByText('Svoboda Petr · C1.1')).toBeVisible();
      expect(within(dialog).getByText('Černá Eva · C2.1')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { ids: [4, 5] },
      });
    });
  });

  describe('when the user refreshes the list', () => {
    it('should load the records that arrived meanwhile', async () => {
      renderPending([
        mockGetImportZaznamy({ result: mockPagedResult([]) }),
        mockGetImportZaznamy({ result: waiting }),
      ]);
      await screen.findByText('Žádné záznamy nečekají na zpracování.');

      await userEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

      expect(await screen.findByText('Svoboda Petr')).toBeVisible();
    });
  });
});

function renderPending(mocks: Array<HttpHandler>): void {
  renderWithProviders(
    <Routes>
      <Route path="/import" element={<PendingImportsContainer />} />
      <Route path="/serie/9" element={<p>Detail série 9</p>} />
    </Routes>,
    { route: '/import', mocks }
  );
}

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Záznamy ke zpracování' });
}

async function findRow(pacient: string): Promise<HTMLElement> {
  return within(await findTable()).getByRole('row', {
    name: new RegExp(pacient),
  });
}
