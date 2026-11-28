import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { sessionStore } from '../../api/session';
import { mockAuthSession, mockAuthUser } from '../../test/mocks/session';
import { renderWithProviders } from '../../test/renderWithProviders';
import { screen, within } from '../../test/ui5/screen';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('should show the application name and the signed-in user with their role', async () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie',
      session: mockAuthSession({
        user: mockAuthUser({ fullName: 'Dvořák Karel', role: 'Lekar' }),
      }),
    });

    expect(await screen.findByText('RT-CareFlow')).toBeVisible();
    expect(screen.getByText('Radiotherapy Workflow')).toBeVisible();
    expect(screen.getByText('Dvořák Karel (lékař)')).toBeVisible();
  });

  it('should offer every section of the application in the main navigation', () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie',
      session: mockAuthSession(),
    });

    const navigation = screen.getByRole('navigation', {
      name: 'Hlavní navigace',
    });
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      ['Série', '/serie'],
      ['Pacienti', '/pacienti'],
      ['Statistika', '/statistika'],
      ['Dashboard', '/provoz-lu'],
      ['Číselníky', '/ciselniky'],
      ['Import', '/import'],
      ['Migrace dat', '/migrace'],
    ]);
  });

  it('should render the current page in the main area and mark its navigation link as current', () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie',
      session: mockAuthSession(),
    });

    expect(
      within(screen.getByRole('main')).getByText('Seznam sérií')
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Série' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: 'Pacienti' })).not.toHaveAttribute(
      'aria-current'
    );
  });

  it('should keep the navigation link current on a page below its section', () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie/5',
      session: mockAuthSession(),
    });

    expect(screen.getByRole('link', { name: 'Série' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  describe('when the user follows a navigation link', () => {
    it('should open that section', async () => {
      renderWithProviders(<ShellRoutes />, {
        route: '/serie',
        session: mockAuthSession(),
      });

      await userEvent.click(screen.getByRole('link', { name: 'Migrace dat' }));

      expect(screen.getByText('Migrace ze starého systému')).toBeVisible();
      expect(screen.getByRole('link', { name: 'Migrace dat' })).toHaveAttribute(
        'aria-current',
        'page'
      );
    });
  });

  describe('when the user opens the menu on a narrow screen', () => {
    it('should say that the navigation is open and offer to close it', async () => {
      renderWithProviders(<ShellRoutes />, {
        route: '/serie',
        session: mockAuthSession(),
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Otevřít menu' })
      );

      expect(
        screen.getByRole('button', { name: 'Zavřít menu' })
      ).toHaveAttribute('aria-expanded', 'true');
    });

    it('should close the navigation after the user picks a section', async () => {
      renderWithProviders(<ShellRoutes />, {
        route: '/serie',
        session: mockAuthSession(),
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Otevřít menu' })
      );

      await userEvent.click(screen.getByRole('link', { name: 'Migrace dat' }));

      expect(
        screen.getByRole('button', { name: 'Otevřít menu' })
      ).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('when the user logs out', () => {
    it('should end the session', async () => {
      renderWithProviders(<ShellRoutes />, {
        route: '/serie',
        session: mockAuthSession(),
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Odhlásit se' })
      );

      expect(sessionStore.get()).toBeUndefined();
    });
  });
});

const ShellRoutes: React.FC = () => (
  <Routes>
    <Route element={<AppShell />}>
      <Route path="/serie" element={<p>Seznam sérií</p>} />
      <Route path="/serie/:id" element={<p>Detail série</p>} />
      <Route path="/migrace" element={<p>Migrace ze starého systému</p>} />
    </Route>
  </Routes>
);
