import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { MasterDetailLayout } from './MasterDetailLayout';

describe('MasterDetailLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show only the master pane when there is no detail', () => {
    renderWithProviders(
      <MasterDetailLayout master={<p>Seznam</p>} detail={undefined} />
    );

    expect(screen.getByText('Seznam')).toBeVisible();
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('should show the detail pane next to the master pane with a divider to resize them', async () => {
    renderWithProviders(
      <MasterDetailLayout master={<p>Seznam</p>} detail={<p>Detail</p>} />
    );

    expect(screen.getByText('Seznam')).toBeVisible();
    expect(screen.getByText('Detail')).toBeVisible();
    expect(await screen.findByRole('separator')).toBeVisible();
  });

  describe('on a narrow screen', () => {
    it('should show the detail pane instead of the master pane', () => {
      mockNarrowScreen();
      renderWithProviders(
        <MasterDetailLayout master={<p>Seznam</p>} detail={<p>Detail</p>} />
      );

      expect(screen.getByText('Detail')).toBeVisible();
      expect(screen.getByText('Seznam')).not.toBeVisible();
    });

    it('should show the master pane while there is no detail', () => {
      mockNarrowScreen();
      renderWithProviders(
        <MasterDetailLayout master={<p>Seznam</p>} detail={undefined} />
      );

      expect(screen.getByText('Seznam')).toBeVisible();
    });
  });
});

function mockNarrowScreen(): void {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: query === '(max-width: 1023px)',
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}
