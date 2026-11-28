import { describe, expect, it, vi } from 'vitest';
import { pacientEditLockStore } from './pacientEditLockStore';

describe('pacientEditLockStore', () => {
  it('should have no lock until one is reserved and confirmed', () => {
    expect(pacientEditLockStore.get()).toBeUndefined();
  });

  it('should accept a reservation, which is not offered before it is confirmed', () => {
    const isReserved = pacientEditLockStore.reserve(
      { patientId: 7, token: 'abc' },
      vi.fn()
    );

    expect(isReserved).toBe(true);
    expect(pacientEditLockStore.get()).toBeUndefined();
  });

  it('should offer the lock once it is confirmed', () => {
    const lock = { patientId: 7, token: 'abc' };
    pacientEditLockStore.reserve(lock, vi.fn());

    pacientEditLockStore.confirm(lock);

    expect(pacientEditLockStore.get()).toEqual({ patientId: 7, token: 'abc' });
  });

  it('should not confirm a lock other than the reserved one', () => {
    pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, vi.fn());

    pacientEditLockStore.confirm({ patientId: 7, token: 'abc' });

    expect(pacientEditLockStore.get()).toBeUndefined();
  });

  it('should refuse a reservation while another lock is reserved or held', () => {
    const lock = { patientId: 7, token: 'abc' };
    pacientEditLockStore.reserve(lock, vi.fn());

    expect(
      pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn())
    ).toBe(false);
    pacientEditLockStore.confirm(lock);

    expect(
      pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn())
    ).toBe(false);
    expect(pacientEditLockStore.get()).toBe(lock);
  });

  describe('when a lock is released', () => {
    it('should say that a confirmed lock was held and accept another reservation', () => {
      const lock = { patientId: 7, token: 'abc' };
      pacientEditLockStore.reserve(lock, vi.fn());
      pacientEditLockStore.confirm(lock);

      expect(pacientEditLockStore.release(lock)).toBe(true);

      expect(pacientEditLockStore.get()).toBeUndefined();
      expect(
        pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn())
      ).toBe(true);
    });

    it('should say that a lock which was only reserved was not held', () => {
      const lock = { patientId: 7, token: 'abc' };
      pacientEditLockStore.reserve(lock, vi.fn());

      expect(pacientEditLockStore.release(lock)).toBe(false);

      expect(
        pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn())
      ).toBe(true);
    });

    it('should keep the lock of somebody else', () => {
      const lock = { patientId: 7, token: 'abc' };
      pacientEditLockStore.reserve(lock, vi.fn());
      pacientEditLockStore.confirm(lock);

      expect(pacientEditLockStore.release({ patientId: 7, token: 'abc' })).toBe(
        false
      );

      expect(pacientEditLockStore.get()).toBe(lock);
    });
  });

  describe('when the API reports that a lock was lost', () => {
    it('should tell the owner of the lock who holds it now', () => {
      const onLost = vi.fn();
      pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, onLost);

      pacientEditLockStore.reportLost('abc', 'Novák Jan');

      expect(onLost).toHaveBeenCalledWith('Novák Jan');
    });

    it('should ignore the token of a lock that is no longer active', () => {
      const onLost = vi.fn();
      pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, onLost);

      pacientEditLockStore.reportLost('old', undefined);

      expect(onLost).not.toHaveBeenCalled();
    });
  });

  describe('when an edit attempts to reserve a lock', () => {
    it('should tell the subscribers about every attempt, granted or refused', () => {
      const listener = vi.fn();
      const unsubscribe = pacientEditLockStore.subscribeToAttempts(listener);

      pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, vi.fn());
      pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn());

      expect(listener).toHaveBeenCalledTimes(2);
      unsubscribe();
    });

    it('should stop telling a subscriber that unsubscribed', () => {
      const listener = vi.fn();
      const unsubscribe = pacientEditLockStore.subscribeToAttempts(listener);

      unsubscribe();
      pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, vi.fn());

      expect(listener).not.toHaveBeenCalled();
    });
  });

  it('should forget the lock when cleared', () => {
    const lock = { patientId: 7, token: 'abc' };
    pacientEditLockStore.reserve(lock, vi.fn());
    pacientEditLockStore.confirm(lock);

    pacientEditLockStore.clear();

    expect(pacientEditLockStore.get()).toBeUndefined();
    expect(
      pacientEditLockStore.reserve({ patientId: 8, token: 'def' }, vi.fn())
    ).toBe(true);
  });
});
