import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockDevLogin, mockGetDevUsers } from '../test/mocks/auth';
import { mockAuthSession, mockAuthUser } from '../test/mocks/session';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { useDevLogin, useDevUsers } from './auth';

describe('auth', () => {
  describe('useDevUsers', () => {
    it('should return the users that can log in', async () => {
      const users = [
        mockAuthUser({ uzivatelID: 1, fullName: 'Novák Jan' }),
        mockAuthUser({
          uzivatelID: 2,
          fullName: 'Dvořák Karel',
          role: 'Lekar',
        }),
      ];

      const { result } = renderHookWithProviders(() => useDevUsers(), {
        mocks: [mockGetDevUsers({ result: users })],
      });

      await waitFor(() => expect(result.current.data).toEqual(users));
    });

    it('should report an error when the users cannot be loaded', async () => {
      const { result } = renderHookWithProviders(() => useDevUsers(), {
        mocks: [mockGetDevUsers({ status: 500 })],
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
    });
  });

  describe('useDevLogin', () => {
    it('should request a token for the user and return the session', async () => {
      const onRequest = vi.fn();
      const session = mockAuthSession({ token: 'jwt-token' });
      const { result } = renderHookWithProviders(() => useDevLogin(), {
        mocks: [mockDevLogin({ result: session, onRequest })],
      });

      const loggedIn = await act(() => result.current.mutateAsync(7));

      expect(loggedIn).toEqual(session);
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { uzivatelId: 7 },
      });
    });
  });
});
