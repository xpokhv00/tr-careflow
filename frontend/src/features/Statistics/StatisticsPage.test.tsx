import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockGetPlanStatistics } from '../../test/mocks/statistics';
import { renderWithProviders } from '../../test/renderWithProviders';
import { StatisticsPage } from './StatisticsPage';

describe('StatisticsPage', () => {
  it('should show the title, the filters and the plan statistics', async () => {
    renderWithProviders(<StatisticsPage />, {
      mocks: [mockGetPlanStatistics()],
    });

    expect(screen.getByRole('heading', { name: 'Statistika' })).toBeVisible();
    expect(screen.getByLabelText('Zahájení od')).toBeVisible();
    expect(
      screen.getByRole('tab', { name: 'Plány – statistika' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      await screen.findByRole('table', { name: 'Plány fyziků podle techniky' })
    ).toBeVisible();
  });
});
