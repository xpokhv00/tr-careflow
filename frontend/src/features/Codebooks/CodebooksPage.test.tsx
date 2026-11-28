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
import { getText } from '../../test/ui5/interactions';
import { screen, within } from '../../test/ui5/screen';
import { CodebooksPage } from './CodebooksPage';

describe('CodebooksPage', () => {
  it('should show the title, a choice for every codebook and the accelerators first', async () => {
    renderWithProviders(<CodebooksPage />, {
      mocks: [
        mockGetUrychlovace({ result: [mockUrychlovac({ name: 'LU1' })] }),
      ],
    });

    expect(
      await screen.findByRole('heading', { name: 'Číselníky', level: 1 })
    ).toBeVisible();
    const codebooks = screen.getByRole('listbox', { name: 'Typ číselníku' });
    expect(within(codebooks).getAllByRole('option').map(getText)).toEqual([
      'Urychlovače',
      'Techniky',
      'Lokality',
      'Uživatelé',
    ]);
    expect(
      within(codebooks).getByRole('option', { name: 'Urychlovače' })
    ).toHaveAttribute('aria-selected', 'true');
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

      await userEvent.click(
        await screen.findByRole('option', { name: 'Techniky' })
      );

      expect(await screen.findByText('VMAT')).toBeVisible();
      expect(screen.getByRole('option', { name: 'Techniky' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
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

      await userEvent.click(
        await screen.findByRole('option', { name: 'Lokality' })
      );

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

      await userEvent.click(
        await screen.findByRole('option', { name: 'Uživatelé' })
      );

      expect(await screen.findByText('Novák Jan')).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Upravit Novák Jan' })
      ).not.toBeInTheDocument();
    });
  });
});
