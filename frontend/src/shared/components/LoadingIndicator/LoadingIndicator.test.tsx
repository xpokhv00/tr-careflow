import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { LoadingIndicator } from './LoadingIndicator';

describe('LoadingIndicator', () => {
  it('should announce that data is being loaded', () => {
    renderWithProviders(<LoadingIndicator />);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
  });
});
