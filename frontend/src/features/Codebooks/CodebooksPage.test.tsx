import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  mockGetLokality,
  mockGetTechniky,
  mockGetUrychlovace,
  mockGetUzivatele,
  mockLokalita,
  mockTechnika,
  mockUrychlovac,
  mockUzivatel,
} from '../../test/mocks/codebooks';
import { renderWithProviders } from '../../test/renderWithProviders';
import { CodebooksPage } from './CodebooksPage';

describe('CodebooksPage', () => {
  it('should show the title, a tab for every codebook and the accelerators first', async () => {
    renderWithProviders(<CodebooksPage />, {
      mocks: [
        mockGetUrychlovace({ result: [mockUrychlovac({ name: 'LU1' })] }),
      ],
    });

    expect(screen.getByRole('heading', { name: 'Číselníky' })).toBeVisible();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Urychlovače',
      'Techniky',
      'Lokality',
      'Uživatelé',
    ]);
    expect(screen.getByRole('tab', { name: 'Urychlovače' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(await screen.findByText('LU1')).toBeVisible();
  });

  describe('when the user switches to another codebook', () => {
    it('should load and show the techniques', async () => {
      renderWithProviders(<CodebooksPage />, {
        mocks: [
          mockGetUrychlovace(),
          mockGetTechniky({ result: [mockTechnika({ name: 'VMAT' })] }),
        ],
      });

      await userEvent.click(screen.getByRole('tab', { name: 'Techniky' }));

      expect(await screen.findByText('VMAT')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Nová technika' })
      ).toBeVisible();
    });

    it('should load and show the locations', async () => {
      renderWithProviders(<CodebooksPage />, {
        mocks: [
          mockGetUrychlovace(),
          mockGetLokality({ result: [mockLokalita({ name: 'Prostata' })] }),
        ],
      });

      await userEvent.click(screen.getByRole('tab', { name: 'Lokality' }));

      expect(await screen.findByText('Prostata')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Nová lokalita' })
      ).toBeVisible();
    });

    it('should load and show the workers as a read-only list', async () => {
      renderWithProviders(<CodebooksPage />, {
        mocks: [
          mockGetUrychlovace(),
          mockGetUzivatele({
            result: [mockUzivatel({ fullName: 'Novák Jan' })],
          }),
        ],
      });

      await userEvent.click(screen.getByRole('tab', { name: 'Uživatelé' }));

      expect(await screen.findByText('Novák Jan')).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Upravit Novák Jan' })
      ).not.toBeInTheDocument();
    });
  });
});
