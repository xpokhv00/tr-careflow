import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockCreateLokalita,
  mockGetLokality,
  mockLokalita,
  mockUpdateLokalita,
} from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { LokalitaListContainer } from './LokalitaListContainer';

describe('LokalitaListContainer', () => {
  it('should load every location, active or not', async () => {
    const onRequest = vi.fn();
    renderWithProviders(<LokalitaListContainer />, {
      mocks: [
        mockGetLokality({
          result: [
            mockLokalita({ lokalitaID: 1, name: 'Prostata', aktivni: true }),
            mockLokalita({ lokalitaID: 2, name: 'Prsa', aktivni: false }),
          ],
          onRequest,
        }),
      ],
    });

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
    expect(await screen.findByRole('grid', { name: 'Lokality' })).toBeVisible();
    expect(screen.getByText('Prostata')).toBeVisible();
    expect(screen.getByText('Prsa')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
  });

  it('should explain that the codebook could not be loaded', async () => {
    renderWithProviders(<LokalitaListContainer />, {
      mocks: [mockGetLokality({ status: 500 })],
    });

    expect(
      await screen.findByText('Chyba při načítání číselníku')
    ).toBeVisible();
  });

  describe('when the user adds a location', () => {
    it('should create it, close the dialog and reload the codebook', async () => {
      const onRequest = vi.fn();
      const created = mockLokalita({ lokalitaID: 8, name: 'Plíce' });
      renderWithProviders(<LokalitaListContainer />, {
        mocks: [
          mockGetLokality({ result: [] }),
          mockCreateLokalita({ result: created, onRequest }),
          mockGetLokality({ result: [created] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová lokalita' })
      );
      expect(
        screen.getByRole('dialog', { name: 'Nová lokalita' })
      ).toBeVisible();
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'Plíce'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Plíce')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { name: 'Plíce', note: null, aktivni: true },
      });
    });

    it('should keep the dialog open and explain that saving failed', async () => {
      renderWithProviders(<LokalitaListContainer />, {
        mocks: [
          mockGetLokality({ result: [] }),
          mockCreateLokalita({ status: 500 }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová lokalita' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'Plíce'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  describe('when the user edits a location', () => {
    it('should update it and show the change', async () => {
      const onRequest = vi.fn();
      const original = mockLokalita({ lokalitaID: 3, name: 'Prsa' });
      const updated = mockLokalita({ lokalitaID: 3, name: 'Prs' });
      renderWithProviders(<LokalitaListContainer />, {
        mocks: [
          mockGetLokality({ result: [original] }),
          mockUpdateLokalita({ result: updated, onRequest }),
          mockGetLokality({ result: [updated] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit Prsa' })
      );
      expect(
        screen.getByRole('dialog', { name: 'Upravit lokalitu' })
      ).toBeVisible();
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        '{Backspace}'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByRole('button', { name: 'Upravit Prs' })
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { id: 3, name: 'Prs', note: null, aktivni: true },
      });
    });
  });
});
