import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetUzivatele,
  mockUzivatel,
} from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { UzivatelListContainer } from './UzivatelListContainer';

describe('UzivatelListContainer', () => {
  it('should load the workers of every profession, active or not', async () => {
    const onRequest = vi.fn();
    renderWithProviders(<UzivatelListContainer />, {
      mocks: [
        mockGetUzivatele({
          result: [
            mockUzivatel({ uzivatelID: 1, fullName: 'Novák Jan' }),
            mockUzivatel({
              uzivatelID: 2,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
              aktivni: false,
            }),
          ],
          onRequest,
        }),
      ],
    });

    expect(await screen.findByText('Novák Jan')).toBeVisible();
    expect(screen.getByText('Dvořák Karel')).toBeVisible();
    expect(screen.getByText('2 záznamy')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
  });

  it('should explain that the workers could not be loaded', async () => {
    renderWithProviders(<UzivatelListContainer />, {
      mocks: [mockGetUzivatele({ status: 500 })],
    });

    expect(
      await screen.findByText('Chyba při načítání číselníku')
    ).toBeVisible();
  });
});
