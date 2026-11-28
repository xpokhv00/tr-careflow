import { describe, expect, it, vi } from 'vitest';
import { mockGetLuDashboard } from '../../test/mocks/luDashboard';
import { renderWithProviders } from '../../test/renderWithProviders';
import { screen } from '../../test/ui5/screen';
import { LuDashboardPage } from './LuDashboardPage';

describe('LuDashboardPage', () => {
  it('should show the title, the choice of the day and the dashboard of today', async () => {
    const onRequest = vi.fn();
    renderWithProviders(<LuDashboardPage />, {
      mocks: [mockGetLuDashboard({ onRequest })],
    });

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' })
    ).toBeVisible();
    expect(screen.getByRole('group', { name: 'Výběr data' })).toBeVisible();
    expect(
      await screen.findByRole('grid', { name: 'Provoz ozařovacích přístrojů' })
    ).toBeVisible();
    expect(
      screen.getByRole('region', { name: 'Karta Průběh ozařování' })
    ).toBeVisible();
    expect(onRequest).toHaveBeenCalledExactlyOnceWith({
      query: { date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) },
      body: undefined,
    });
  });
});
