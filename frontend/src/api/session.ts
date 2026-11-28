import type { Schemas } from './types';

const STORAGE_KEY = 'rt-careflow.session';

export type UzivatelRole = Schemas['UzivatelRole'];

export type AuthUser = Schemas['DevUserDto'];

export type AuthSession = Pick<Schemas['DevTokenResponse'], 'token' | 'user'>;

type Listener = () => void;

export const sessionStore = {
  get: (): AuthSession | undefined => currentSession,
  set: (session: AuthSession): void => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    publish(session);
  },
  clear: (): void => {
    localStorage.removeItem(STORAGE_KEY);
    publish(undefined);
  },
  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
} as const;

const listeners = new Set<Listener>();

let currentSession = readStoredSession();

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    publish(readStoredSession());
  }
});

function publish(session: AuthSession | undefined): void {
  currentSession = session;
  listeners.forEach((listener) => listener());
}

function readStoredSession(): AuthSession | undefined {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    return isAuthSession(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { token, user } = value as Partial<AuthSession>;
  return (
    typeof token === 'string' &&
    typeof user === 'object' &&
    user !== null &&
    typeof user.fullName === 'string'
  );
}
