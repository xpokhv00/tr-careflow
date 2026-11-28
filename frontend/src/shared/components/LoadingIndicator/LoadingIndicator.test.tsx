import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { LoadingIndicator } from './LoadingIndicator';

describe('LoadingIndicator', () => {
  it('should announce that data is being loaded', () => {
    renderWithProviders(<LoadingIndicator />);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
  });

  it('should say what is being loaded when it is told', async () => {
    renderWithProviders(<LoadingIndicator label="Načítání přehledu…" />);

    expect(
      screen.getByRole('status', { name: 'Načítání přehledu…' })
    ).toBeVisible();
    expect(await screen.findByText('Načítání přehledu…')).toBeVisible();
  });
});
