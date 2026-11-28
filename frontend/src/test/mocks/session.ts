import type { AuthSession, AuthUser } from '../../api/session';

export function mockAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    uzivatelID: 1,
    externalID: 'fyzik1',
    fullName: 'Novák Jan',
    role: 'Fyzik',
    ...overrides,
  };
}

export function mockAuthSession(
  overrides: Partial<AuthSession> = {}
): AuthSession {
  return {
    token: 'test-token',
    user: mockAuthUser(),
    ...overrides,
  };
}
