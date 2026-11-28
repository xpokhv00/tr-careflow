import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { TableToolbar } from './TableToolbar';

describe('TableToolbar', () => {
  it('should show the title as a heading next to the actions', async () => {
    renderWithProviders(
      <TableToolbar title="14 záznamů">
        <button>Nový urychlovač</button>
      </TableToolbar>
    );

    expect(
      await screen.findByRole('heading', { name: '14 záznamů', level: 2 })
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Nový urychlovač' })
    ).toBeVisible();
  });

  it('should show the title alone when there are no actions', async () => {
    renderWithProviders(<TableToolbar title="3 záznamy" />);

    expect(
      await screen.findByRole('heading', { name: '3 záznamy', level: 2 })
    ).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
