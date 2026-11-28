import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { sessionStore } from '../../api/session';
import { mockAuthSession, mockAuthUser } from '../../test/mocks/session';
import { renderWithProviders } from '../../test/renderWithProviders';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('should show the application name and the signed-in user with their role', () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie',
      session: mockAuthSession({
        user: mockAuthUser({ fullName: 'Dvořák Karel', role: 'Lekar' }),
      }),
    });

    expect(
      screen.getByRole('link', {
        name: 'RT-CareFlow\u00a0Radiotherapy Workflow',
      })
    ).toBeVisible();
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

  it('should render the current page and mark its navigation link as current', () => {
    renderWithProviders(<ShellRoutes />, {
      route: '/serie',
      session: mockAuthSession(),
    });

    expect(screen.getByText('Seznam sérií')).toBeVisible();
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
    });
  });

  describe('when the user logs out', () => {
    it('should end the session', async () => {
      renderWithProviders(<ShellRoutes />, {
        route: '/serie',
        session: mockAuthSession(),
      });

      await userEvent.click(
        screen.getByRole('button', { name: 'Odhlásit se' })
      );

      expect(sessionStore.get()).toBeUndefined();
    });
  });
});

const ShellRoutes: React.FC = () => (
  <Routes>
    <Route element={<AppShell />}>
      <Route path="/serie" element={<p>Seznam sérií</p>} />
      <Route path="/migrace" element={<p>Migrace ze starého systému</p>} />
    </Route>
  </Routes>
);
