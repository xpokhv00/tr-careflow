import { act, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { sessionStore } from '../../api/session';
import { mockAuthSession, mockAuthUser } from '../../test/mocks/session';
import {
  renderHookWithProviders,
  renderWithProviders,
} from '../../test/renderWithProviders';
import { useAuth } from './AuthProvider';

describe('AuthProvider', () => {
  it('should report nobody signed in without a stored session', () => {
    renderWithProviders(<AuthStatus />);

    expect(screen.getByText('Nepřihlášen')).toBeVisible();
  });

  it('should restore the user from the stored session', () => {
    renderWithProviders(<AuthStatus />, {
      session: mockAuthSession({
        user: mockAuthUser({ fullName: 'Novák Jan' }),
      }),
    });

    expect(screen.getByText('Novák Jan')).toBeVisible();
  });

  describe('when the user logs in', () => {
    it('should expose the user and store the session', async () => {
      renderWithProviders(<AuthStatus />);

      await userEvent.click(screen.getByRole('button', { name: 'Přihlásit' }));

      expect(screen.getByText('Černá Eva')).toBeVisible();
      expect(sessionStore.get()?.user.fullName).toBe('Černá Eva');
    });
  });

  describe('when the user logs out', () => {
    it('should forget the user and the stored session', async () => {
      renderWithProviders(<AuthStatus />, { session: mockAuthSession() });

      await userEvent.click(screen.getByRole('button', { name: 'Odhlásit' }));

      expect(screen.getByText('Nepřihlášen')).toBeVisible();
      expect(sessionStore.get()).toBeUndefined();
    });
  });

  describe('when the API rejects the session', () => {
    it('should report nobody signed in', () => {
      renderWithProviders(<AuthStatus />, { session: mockAuthSession() });

      act(() => sessionStore.clear());

      expect(screen.getByText('Nepřihlášen')).toBeVisible();
    });
  });

  describe('useAuth', () => {
    it('should expose the signed-in user inside an AuthProvider', () => {
      const { result } = renderHookWithProviders(() => useAuth(), {
        session: mockAuthSession({ user: mockAuthUser({ role: 'Lekar' }) }),
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user?.role).toBe('Lekar');
    });

    it('should explain that it needs an AuthProvider when used outside of one', () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const silenceUncaughtError = (event: ErrorEvent): void =>
        event.preventDefault();
      window.addEventListener('error', silenceUncaughtError);

      expect(() => renderHook(() => useAuth())).toThrow(
        'useAuth must be used within an AuthProvider'
      );

      window.removeEventListener('error', silenceUncaughtError);
      consoleError.mockRestore();
    });
  });
});

const AuthStatus: React.FC = () => {
  const { user, isAuthenticated, logIn, logOut } = useAuth();

  return (
    <>
      <p>{isAuthenticated ? user?.fullName : 'Nepřihlášen'}</p>
      <button
        onClick={() =>
          logIn(
            mockAuthSession({ user: mockAuthUser({ fullName: 'Černá Eva' }) })
          )
        }
      >
        Přihlásit
      </button>
      <button onClick={logOut}>Odhlásit</button>
    </>
  );
};
