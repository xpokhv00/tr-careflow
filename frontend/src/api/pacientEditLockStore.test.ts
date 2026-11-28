import { describe, expect, it, vi } from 'vitest';
import { pacientEditLockStore } from './pacientEditLockStore';

describe('pacientEditLockStore', () => {
  it('should be free and have no lock until one is reserved', () => {
    expect(pacientEditLockStore.isFree()).toBe(true);
    expect(pacientEditLockStore.get()).toBeUndefined();
  });

  it('should be taken by a reserved lock, which is not offered before it is confirmed', () => {
    pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, vi.fn());

    expect(pacientEditLockStore.isFree()).toBe(false);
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

  describe('when a lock is released', () => {
    it('should be free again and say that a confirmed lock was held', () => {
      const lock = { patientId: 7, token: 'abc' };
      pacientEditLockStore.reserve(lock, vi.fn());
      pacientEditLockStore.confirm(lock);

      expect(pacientEditLockStore.release(lock)).toBe(true);

      expect(pacientEditLockStore.isFree()).toBe(true);
      expect(pacientEditLockStore.get()).toBeUndefined();
    });

    it('should say that a lock which was only reserved was not held', () => {
      const lock = { patientId: 7, token: 'abc' };
      pacientEditLockStore.reserve(lock, vi.fn());

      expect(pacientEditLockStore.release(lock)).toBe(false);

      expect(pacientEditLockStore.isFree()).toBe(true);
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

  it('should forget the lock when cleared', () => {
    const lock = { patientId: 7, token: 'abc' };
    pacientEditLockStore.reserve(lock, vi.fn());
    pacientEditLockStore.confirm(lock);

    pacientEditLockStore.clear();

    expect(pacientEditLockStore.isFree()).toBe(true);
    expect(pacientEditLockStore.get()).toBeUndefined();
  });
});
