import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { getText } from '../../../test/ui5/interactions';
import { screen } from '../../../test/ui5/screen';
import { RouterLink } from './RouterLink';

describe('RouterLink', () => {
  it('should be a link with the address of the target', async () => {
    renderLink(<RouterLink to="/pacienti/7">Svoboda</RouterLink>);

    expect(
      await screen.findByRole('link', { name: 'Svoboda' })
    ).toHaveAttribute('href', '/pacienti/7');
  });

  it('should be named by the accessible name when it has one', async () => {
    renderLink(
      <RouterLink
        to="/pacienti/7"
        accessibleName="Otevřít detail pacienta Svoboda Petr"
      >
        Svoboda
      </RouterLink>
    );

    expect(
      getText(
        await screen.findByRole('link', {
          name: 'Otevřít detail pacienta Svoboda Petr',
        })
      )
    ).toBe('Svoboda');
  });

  describe('when the user clicks it', () => {
    it('should open the target inside the application', async () => {
      renderLink(<RouterLink to="/pacienti/7">Svoboda</RouterLink>);

      await userEvent.click(
        await screen.findByRole('link', { name: 'Svoboda' })
      );

      expect(await screen.findByText('Detail pacienta 7')).toBeVisible();
    });
  });

  describe('when the user clicks it with a modifier key', () => {
    it('should leave opening the address to the browser', async () => {
      const user = userEvent.setup();
      renderLink(<RouterLink to="/pacienti/7">Svoboda</RouterLink>);
      const link = await screen.findByRole('link', { name: 'Svoboda' });
      // jsdom cannot open an address; the click stops before it would try.
      window.addEventListener('click', (event) => event.preventDefault(), {
        capture: true,
        once: true,
      });

      await user.keyboard('{Control>}');
      await user.click(link);

      expect(screen.queryByText('Detail pacienta 7')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Svoboda' })).toBeVisible();
    });
  });
});

function renderLink(link: React.ReactElement): void {
  renderWithProviders(
    <Routes>
      <Route path="/pacienti" element={link} />
      <Route path="/pacienti/7" element={<p>Detail pacienta 7</p>} />
    </Routes>,
    { route: '/pacienti' }
  );
}
