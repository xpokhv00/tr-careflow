import { describe, expect, it, vi } from 'vitest';
import { mockAuthSession, mockAuthUser } from '../test/mocks/session';
import { sessionStore } from './session';

const STORAGE_KEY = 'rt-careflow.session';

describe('sessionStore', () => {
  it('should have no session until one is set', () => {
    expect(sessionStore.get()).toBeUndefined();
  });

  it('should return and persist the session that was set', () => {
    const session = mockAuthSession({ token: 'abc' });

    sessionStore.set(session);

    expect(sessionStore.get()).toEqual(session);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(session));
  });

  it('should forget and remove the persisted session when cleared', () => {
    sessionStore.set(mockAuthSession());

    sessionStore.clear();

    expect(sessionStore.get()).toBeUndefined();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('should notify subscribers when the session changes', () => {
    const listener = vi.fn();
    const unsubscribe = sessionStore.subscribe(listener);

    sessionStore.set(mockAuthSession());
    sessionStore.clear();

    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('should stop notifying a subscriber after it unsubscribes', () => {
    const listener = vi.fn();
    const unsubscribe = sessionStore.subscribe(listener);

    unsubscribe();
    sessionStore.set(mockAuthSession());

    expect(listener).not.toHaveBeenCalled();
  });

  describe('when another browser tab changes the stored session', () => {
    it('should pick up the session stored by the other tab', () => {
      const session = mockAuthSession({
        user: mockAuthUser({ fullName: 'Dvořák Karel' }),
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));

      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));

      expect(sessionStore.get()).toEqual(session);
    });

    it('should ignore a stored value that is not a session', () => {
      localStorage.setItem(STORAGE_KEY, '{"token":42}');

      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));

      expect(sessionStore.get()).toBeUndefined();
    });

    it('should ignore a stored value that is not valid JSON', () => {
      localStorage.setItem(STORAGE_KEY, 'not-json');

      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));

      expect(sessionStore.get()).toBeUndefined();
    });
  });
});
