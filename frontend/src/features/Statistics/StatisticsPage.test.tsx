import { describe, expect, it } from 'vitest';
import { mockGetPlanStatistics } from '../../test/mocks/statistics';
import { renderWithProviders } from '../../test/renderWithProviders';
import { screen } from '../../test/ui5/screen';
import { StatisticsPage } from './StatisticsPage';

describe('StatisticsPage', () => {
  it('should show the title, the filters and the plan statistics', async () => {
    renderWithProviders(<StatisticsPage />, {
      mocks: [mockGetPlanStatistics()],
    });

    expect(
      await screen.findByRole('heading', { name: 'Statistika' })
    ).toBeVisible();
    expect(screen.getByLabelText('Zahájení (od – do)')).toBeVisible();
    expect(
      screen.getByRole('option', { name: 'Plány – statistika' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      await screen.findByRole('grid', { name: 'Plány fyziků podle techniky' })
    ).toBeVisible();
  });
});
