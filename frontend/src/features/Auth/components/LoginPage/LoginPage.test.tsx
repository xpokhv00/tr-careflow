import userEvent from '@testing-library/user-event';
import { Navigate, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { sessionStore } from '../../../../api/session';
import { mockDevLogin, mockGetDevUsers } from '../../../../test/mocks/auth';
import { mockAuthSession, mockAuthUser } from '../../../../test/mocks/session';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getOptionNames,
  selectOption,
} from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  const users = [
    mockAuthUser({ uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' }),
    mockAuthUser({ uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' }),
  ];

  it('should offer the users returned by the API', async () => {
    renderWithProviders(<LoginRoutes />, {
      route: '/login',
      mocks: [mockGetDevUsers({ result: users })],
    });

    expect(
      await getOptionNames(await findUserSelect('Novák Jan (fyzik)'))
    ).toEqual(['Novák Jan (fyzik)', 'Dvořák Karel (lékař)']);
  });

  describe('when the user logs in', () => {
    it('should store the session and open the series list', async () => {
      const onRequest = vi.fn();
      const session = mockAuthSession({ token: 'jwt-token', user: users[1] });
      renderWithProviders(<LoginRoutes />, {
        route: '/login',
        mocks: [
          mockGetDevUsers({ result: users }),
          mockDevLogin({ result: session, onRequest }),
        ],
      });

      await selectOption(
        await findUserSelect('Novák Jan (fyzik)'),
        'Dvořák Karel (lékař)'
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Přihlásit se' })
      );

      expect(await screen.findByText('Seznam sérií')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { uzivatelId: 2 },
      });
      expect(sessionStore.get()).toEqual(session);
    });
  });

  describe('when the user was sent to the login page from another page', () => {
    it('should return to that page after logging in', async () => {
      renderWithProviders(<LoginRoutes />, {
        route: '/from-pacienti',
        mocks: [mockGetDevUsers({ result: users }), mockDevLogin()],
      });

      await findUserSelect('Novák Jan (fyzik)');
      await userEvent.click(
        screen.getByRole('button', { name: 'Přihlásit se' })
      );

      expect(await screen.findByText('Seznam pacientů')).toBeVisible();
    });
  });

  describe('when the user is already signed in', () => {
    it('should open the series list straight away', () => {
      renderWithProviders(<LoginRoutes />, {
        route: '/login',
        session: mockAuthSession(),
      });

      expect(screen.getByText('Seznam sérií')).toBeVisible();
    });
  });

  describe('when the users cannot be loaded', () => {
    it('should explain the problem', async () => {
      renderWithProviders(<LoginRoutes />, {
        route: '/login',
        mocks: [mockGetDevUsers({ status: 500 })],
      });

      expect(
        await screen.findByText('Nepodařilo se načíst seznam uživatelů')
      ).toBeVisible();
    });
  });

  describe('when logging in fails', () => {
    it('should explain the problem and stay on the login page', async () => {
      renderWithProviders(<LoginRoutes />, {
        route: '/login',
        mocks: [
          mockGetDevUsers({ result: users }),
          mockDevLogin({ status: 500 }),
        ],
      });

      await findUserSelect('Novák Jan (fyzik)');
      await userEvent.click(
        screen.getByRole('button', { name: 'Přihlásit se' })
      );

      expect(await screen.findByText('Přihlášení se nezdařilo')).toBeVisible();
      expect(sessionStore.get()).toBeUndefined();
      expect(
        screen.getByRole('button', { name: 'Přihlásit se' })
      ).toBeEnabled();
    });
  });
});

const LoginRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/serie" element={<p>Seznam sérií</p>} />
    <Route path="/pacienti" element={<p>Seznam pacientů</p>} />
    <Route
      path="/from-pacienti"
      element={
        <Navigate to="/login" state={{ from: { pathname: '/pacienti' } }} />
      }
    />
  </Routes>
);

function findUserSelect(selectedUser: string): Promise<HTMLElement> {
  return screen.findByText(selectedUser, { selector: '[role="combobox"]' });
}
