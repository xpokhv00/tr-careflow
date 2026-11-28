import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { MasterDetailLayout } from './MasterDetailLayout';

describe('MasterDetailLayout', () => {
  it('should show only the master pane when there is no detail', () => {
    renderWithProviders(
      <MasterDetailLayout master={<p>Seznam</p>} detail={undefined} />
    );

    expect(screen.getByText('Seznam')).toBeVisible();
  });

  it('should show the detail pane next to the master pane', () => {
    renderWithProviders(
      <MasterDetailLayout master={<p>Seznam</p>} detail={<p>Detail</p>} />
    );

    expect(screen.getByText('Seznam')).toBeVisible();
    expect(screen.getByText('Detail')).toBeVisible();
  });
});
