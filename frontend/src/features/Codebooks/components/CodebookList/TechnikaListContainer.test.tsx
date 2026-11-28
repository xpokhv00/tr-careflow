import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockCreateTechnika,
  mockGetTechniky,
  mockTechnika,
  mockUpdateTechnika,
} from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { TechnikaListContainer } from './TechnikaListContainer';

describe('TechnikaListContainer', () => {
  it('should load the techniques with their planning days and verification flag', async () => {
    const onRequest = vi.fn();
    renderWithProviders(<TechnikaListContainer />, {
      mocks: [
        mockGetTechniky({
          result: [
            mockTechnika({
              technikaID: 1,
              name: 'VMAT',
              planningDays: 5,
              requiresVerification: true,
            }),
          ],
          onRequest,
        }),
      ],
    });

    expect(
      await screen.findByRole('heading', { name: 'Techniky' })
    ).toBeVisible();
    expect(
      within(screen.getByRole('row', { name: /VMAT/ }))
        .getAllByRole('cell')
        .slice(0, 5)
        .map((cell) => cell.textContent)
    ).toEqual(['VMAT', '–', '5', 'Ano', 'Aktivní']);
    expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
  });

  it('should explain that the codebook could not be loaded', async () => {
    renderWithProviders(<TechnikaListContainer />, {
      mocks: [mockGetTechniky({ status: 500 })],
    });

    expect(
      await screen.findByText('Chyba při načítání číselníku')
    ).toBeVisible();
  });

  describe('when the user adds a technique', () => {
    it('should create it with the planning days and the verification flag', async () => {
      const onRequest = vi.fn();
      const created = mockTechnika({ technikaID: 8, name: 'SBRT' });
      renderWithProviders(<TechnikaListContainer />, {
        mocks: [
          mockGetTechniky({ result: [] }),
          mockCreateTechnika({ result: created, onRequest }),
          mockGetTechniky({ result: [created] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová technika' })
      );
      expect(
        screen.getByRole('heading', { name: 'Nová technika' })
      ).toBeVisible();
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'SBRT'
      );
      await userEvent.type(
        screen.getByRole('spinbutton', { name: 'Počet dnů pro plánování' }),
        '7'
      );
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Vyžaduje ověření' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('SBRT')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          name: 'SBRT',
          note: null,
          aktivni: true,
          planningDays: 7,
          requiresVerification: true,
        },
      });
    });

    it('should keep the dialog open and show the API message when saving fails', async () => {
      renderWithProviders(<TechnikaListContainer />, {
        mocks: [
          mockGetTechniky({ result: [] }),
          mockCreateTechnika({
            status: 400,
            errorBody: {
              type: 'ValidationError',
              errors: { Name: ['Technika SBRT už existuje'] },
            },
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová technika' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        'SBRT'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByText('Technika SBRT už existuje')
      ).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  describe('when the user edits a technique', () => {
    it('should update it and show the change', async () => {
      const onRequest = vi.fn();
      const original = mockTechnika({
        technikaID: 2,
        name: 'IMRT',
        planningDays: 5,
        requiresVerification: false,
      });
      const updated = mockTechnika({
        technikaID: 2,
        name: 'IMRT',
        planningDays: 5,
        requiresVerification: true,
      });
      renderWithProviders(<TechnikaListContainer />, {
        mocks: [
          mockGetTechniky({ result: [original] }),
          mockUpdateTechnika({ result: updated, onRequest }),
          mockGetTechniky({ result: [updated] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit IMRT' })
      );
      expect(
        screen.getByRole('heading', { name: 'Upravit techniku' })
      ).toBeVisible();
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Vyžaduje ověření' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Ano')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          id: 2,
          name: 'IMRT',
          note: null,
          aktivni: true,
          planningDays: 5,
          requiresVerification: true,
        },
      });
    });
  });
});
