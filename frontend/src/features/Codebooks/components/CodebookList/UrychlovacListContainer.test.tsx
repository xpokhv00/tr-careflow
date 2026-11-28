import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockCreateUrychlovac,
  mockGetUrychlovace,
  mockUpdateUrychlovac,
  mockUrychlovac,
} from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { UrychlovacListContainer } from './UrychlovacListContainer';

describe('UrychlovacListContainer', () => {
  it('should load every accelerator, active or not', async () => {
    const onRequest = vi.fn();
    renderWithProviders(<UrychlovacListContainer />, {
      mocks: [
        mockGetUrychlovace({
          result: [
            mockUrychlovac({ urychlovacID: 1, name: 'LU1', aktivni: true }),
            mockUrychlovac({ urychlovacID: 2, name: 'LU6', aktivni: false }),
          ],
          onRequest,
        }),
      ],
    });

    expect(
      await screen.findByRole('grid', { name: 'Urychlovače' })
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: '2 záznamy' })).toBeVisible();
    expect(screen.getByText('LU1')).toBeVisible();
    expect(screen.getByText('LU6')).toBeVisible();
    expect(screen.getByText('Neaktivní')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
  });

  it('should also list an accelerator that has only an external identifier', async () => {
    renderWithProviders(<UrychlovacListContainer />, {
      mocks: [
        mockGetUrychlovace({
          result: [
            mockUrychlovac({
              urychlovacID: 1,
              name: 'LU1',
              externalID: 'TrueBeam_LU1',
            }),
            mockUrychlovac({
              urychlovacID: 9,
              name: '',
              externalID: 'TrueBeam_LU9',
            }),
          ],
        }),
      ],
    });

    expect(await screen.findByText('TrueBeam_LU1')).toBeVisible();
    expect(screen.getByText('TrueBeam_LU9')).toBeVisible();
    expect(
      screen.getByRole('columnheader', { name: 'Externí ID' })
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Upravit TrueBeam_LU9' })
    ).toBeVisible();
  });

  it('should explain that the codebook could not be loaded and not offer to add an entry', async () => {
    renderWithProviders(<UrychlovacListContainer />, {
      mocks: [mockGetUrychlovace({ status: 500 })],
    });

    expect(
      await screen.findByText('Chyba při načítání číselníku')
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Nový urychlovač' })
    ).not.toBeInTheDocument();
  });

  describe('when the user adds an accelerator', () => {
    it('should create it, close the dialog and reload the codebook', async () => {
      const onRequest = vi.fn();
      const created = mockUrychlovac({ urychlovacID: 8, name: 'LU8' });
      renderWithProviders(<UrychlovacListContainer />, {
        mocks: [
          mockGetUrychlovace({ result: [] }),
          mockCreateUrychlovac({ result: created, onRequest }),
          mockGetUrychlovace({ result: [created] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nový urychlovač' })
      );
      expect(
        screen.getByRole('dialog', { name: 'Nový urychlovač' })
      ).toBeVisible();
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'LU8'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Halcyon'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('LU8')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { name: 'LU8', note: 'Halcyon', aktivni: true },
      });
    });

    it('should keep the dialog open and show the API message when saving fails', async () => {
      renderWithProviders(<UrychlovacListContainer />, {
        mocks: [
          mockGetUrychlovace({ result: [] }),
          mockCreateUrychlovac({
            status: 400,
            errorBody: { error: 'Urychlovač LU8 už existuje' },
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nový urychlovač' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'LU8'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
      expect(screen.getByText('Urychlovač LU8 už existuje')).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('should not show the failure of the previous attempt when the dialog is opened again', async () => {
      renderWithProviders(<UrychlovacListContainer />, {
        mocks: [
          mockGetUrychlovace({ result: [] }),
          mockCreateUrychlovac({ status: 500 }),
        ],
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Nový urychlovač' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'LU8'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));
      await screen.findByText('Uložení se nezdařilo');
      await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

      await userEvent.click(
        screen.getByRole('button', { name: 'Nový urychlovač' })
      );

      expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('');
      expect(
        screen.queryByText('Uložení se nezdařilo')
      ).not.toBeInTheDocument();
    });
  });

  describe('when the user edits an accelerator', () => {
    it('should update it and show the change', async () => {
      const onRequest = vi.fn();
      const original = mockUrychlovac({
        urychlovacID: 2,
        name: 'LU2',
        note: 'Clinac',
        aktivni: true,
      });
      const updated = mockUrychlovac({
        urychlovacID: 2,
        name: 'LU2',
        note: 'Clinac',
        aktivni: false,
      });
      renderWithProviders(<UrychlovacListContainer />, {
        mocks: [
          mockGetUrychlovace({ result: [original] }),
          mockUpdateUrychlovac({ result: updated, onRequest }),
          mockGetUrychlovace({ result: [updated] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit LU2' })
      );
      expect(
        screen.getByRole('dialog', { name: 'Upravit urychlovač' })
      ).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('LU2');
      await userEvent.click(screen.getByRole('checkbox', { name: 'Aktivní' }));
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Neaktivní')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { id: 2, name: 'LU2', note: 'Clinac', aktivni: false },
      });
    });
  });
});
