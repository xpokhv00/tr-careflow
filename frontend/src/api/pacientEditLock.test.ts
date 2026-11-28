import { act } from '@testing-library/react';
import type { RenderHookResult } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mockAcquirePacientEditLock,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
  mockRenewPacientEditLock,
} from '../test/mocks/pacientEditLock';
import { mockArchiveSerie } from '../test/mocks/serie';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { server } from '../test/server';
import { apiClient } from './client';
import { usePacientEditLock } from './pacientEditLock';
import { pacientEditLockStore } from './pacientEditLockStore';

const RENEWAL_INTERVAL_MS = 20_000;
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type LockHook = RenderHookResult<
  ReturnType<typeof usePacientEditLock>,
  undefined
>;

describe('usePacientEditLock', () => {
  it('should hold no lock until one is acquired', () => {
    const { result } = renderHookWithProviders(() => usePacientEditLock());

    expect(result.current.isHeld).toBe(false);
    expect(result.current.isAcquiring).toBe(false);
    expect(result.current.failure).toBeUndefined();
  });

  describe('when a lock is acquired', () => {
    it('should take the lock of the patient with a new token and hold it', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7, onRequest })],
      });

      const isAcquired = await act(() => result.current.acquire(7));

      expect(isAcquired).toBe(true);
      expect(result.current.isHeld).toBe(true);
      expect(result.current.isAcquiring).toBe(false);
      expect(onRequest).toHaveBeenCalledWith({
        query: { acquire: 'true' },
        body: undefined,
      });
      expect(pacientEditLockStore.get()).toEqual({
        patientId: 7,
        token: expect.stringMatching(UUID_PATTERN),
      });
    });

    it('should say that it is acquiring until the API answers', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });

      let acquiring = Promise.resolve(false);
      act(() => {
        acquiring = result.current.acquire(7);
      });

      expect(result.current.isAcquiring).toBe(true);
      expect(result.current.isHeld).toBe(false);
      expect(pacientEditLockStore.get()).toBeUndefined();
      await act(() => acquiring);
    });

    it('should not ask again for the patient whose lock it already holds', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });
      await act(() => result.current.acquire(7));

      const isAcquired = await act(() => result.current.acquire(7));

      expect(isAcquired).toBe(true);
    });

    it('should report who is editing the patient when somebody else holds the lock', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({
            pacientId: 7,
            ...mockPacientLockedBy('Novák Jan'),
          }),
        ],
      });

      const isAcquired = await act(() => result.current.acquire(7));

      expect(isAcquired).toBe(false);
      expect(result.current.isHeld).toBe(false);
      expect(result.current.failure).toEqual({
        reason: 'heldByOther',
        holder: 'Novák Jan',
      });
      expect(pacientEditLockStore.get()).toBeUndefined();
    });

    it('should report that the lock is unavailable when the request fails', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7, status: 500 })],
      });

      const isAcquired = await act(() => result.current.acquire(7));

      expect(isAcquired).toBe(false);
      expect(result.current.failure).toEqual({ reason: 'unavailable' });
      expect(pacientEditLockStore.get()).toBeUndefined();
    });

    it('should forget the failure of the previous attempt', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7, status: 500 }),
          mockAcquirePacientEditLock({ pacientId: 7 }),
        ],
      });
      await act(() => result.current.acquire(7));

      await act(() => result.current.acquire(7));

      expect(result.current.failure).toBeUndefined();
      expect(result.current.isHeld).toBe(true);
    });

    it('should make the other edits of this browser tab forget their failed attempts', async () => {
      const { result } = renderHookWithProviders(
        () => ({ first: usePacientEditLock(), second: usePacientEditLock() }),
        {
          mocks: [
            mockAcquirePacientEditLock({
              pacientId: 7,
              ...mockPacientLockedBy('Novák Jan'),
            }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
          ],
        }
      );
      await act(() => result.current.first.acquire(7));
      expect(result.current.first.failure).toEqual({
        reason: 'heldByOther',
        holder: 'Novák Jan',
      });

      await act(() => result.current.second.acquire(7));

      expect(result.current.first.failure).toBeUndefined();
      expect(result.current.second.isHeld).toBe(true);
    });

    it('should keep only the refusal of the latest attempt while another edit holds a lock', async () => {
      const { result } = renderHookWithProviders(
        () => ({
          holder: usePacientEditLock(),
          first: usePacientEditLock(),
          second: usePacientEditLock(),
        }),
        { mocks: [mockAcquirePacientEditLock({ pacientId: 7 })] }
      );
      await act(() => result.current.holder.acquire(7));
      await act(() => result.current.first.acquire(7));
      expect(result.current.first.failure).toEqual({ reason: 'busy' });

      await act(() => result.current.second.acquire(8));

      expect(result.current.first.failure).toBeUndefined();
      expect(result.current.second.failure).toEqual({ reason: 'busy' });
      expect(result.current.holder.isHeld).toBe(true);
    });

    it('should refuse while another edit of this browser tab holds a lock', async () => {
      const { result } = renderHookWithProviders(
        () => ({ first: usePacientEditLock(), second: usePacientEditLock() }),
        { mocks: [mockAcquirePacientEditLock({ pacientId: 7 })] }
      );
      await act(() => result.current.first.acquire(7));

      const isAcquired = await act(() => result.current.second.acquire(8));

      expect(isAcquired).toBe(false);
      expect(result.current.second.failure).toEqual({ reason: 'busy' });
      expect(result.current.first.isHeld).toBe(true);
    });
  });

  describe('when the lock is released', () => {
    it('should give the lock back and hold nothing', async () => {
      const onRelease = vi.fn();
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });
      await act(() => result.current.acquire(7));

      await act(() => result.current.release());

      expect(onRelease).toHaveBeenCalledOnce();
      expect(result.current.isHeld).toBe(false);
      expect(pacientEditLockStore.get()).toBeUndefined();
    });

    it('should request nothing when no lock is held', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock());

      await act(() => result.current.release());

      expect(result.current.isHeld).toBe(false);
    });

    it('should give back a lock that the API grants after the release', async () => {
      const onRelease = vi.fn();
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });
      let acquiring = Promise.resolve(true);
      act(() => {
        acquiring = result.current.acquire(7);
      });

      await act(() => result.current.release());

      expect(await act(() => acquiring)).toBe(false);
      expect(onRelease).toHaveBeenCalledOnce();
      expect(result.current.isHeld).toBe(false);
      expect(result.current.isAcquiring).toBe(false);
    });
  });

  describe('when the component that holds the lock goes away', () => {
    it('should give the lock back', async () => {
      const onRelease = vi.fn();
      const { result, unmount } = renderHookWithProviders(
        () => usePacientEditLock(),
        {
          mocks: [
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );
      await act(() => result.current.acquire(7));

      unmount();

      await vi.waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
      expect(pacientEditLockStore.get()).toBeUndefined();
    });
  });

  describe('when a change of the patient is refused because the lock is gone', () => {
    it('should stop holding the lock, tell the editor and report who holds it now', async () => {
      const onLost = vi.fn();
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockArchiveSerie({ serieId: 5, ...mockPacientLockedBy('Novák Jan') }),
        ],
      });
      await act(() => result.current.acquire(7, { onLost }));

      await act(() =>
        apiClient.post('/serie/5/archive').catch(() => undefined)
      );

      expect(onLost).toHaveBeenCalledOnce();
      expect(result.current.isHeld).toBe(false);
      expect(result.current.failure).toEqual({
        reason: 'heldByOther',
        holder: 'Novák Jan',
      });
      expect(pacientEditLockStore.get()).toBeUndefined();
    });

    it('should report an expired lock when nobody else holds it', async () => {
      const { result } = renderHookWithProviders(() => usePacientEditLock(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockArchiveSerie({
            serieId: 5,
            status: 423,
            errorBody: {
              error: 'Platnost zámku vypršela. Otevřete úpravy znovu.',
            },
          }),
        ],
      });
      await act(() => result.current.acquire(7));

      await act(() =>
        apiClient.post('/serie/5/archive').catch(() => undefined)
      );

      expect(result.current.failure).toEqual({ reason: 'expired' });
    });
  });

  describe('while the lock is held', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should renew the lock every 20 seconds', async () => {
      const onRenew = vi.fn();
      const lock = await renderHeldLock({ pacientId: 7 });
      server.use(
        mockRenewPacientEditLock({
          pacientId: 7,
          maxUsageCount: 2,
          onRequest: onRenew,
        })
      );

      vi.advanceTimersByTime(RENEWAL_INTERVAL_MS - 1);
      expect(onRenew).not.toHaveBeenCalled();
      await advanceUntil(1, () => expect(onRenew).toHaveBeenCalledTimes(1));
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(2)
      );

      expect(onRenew).toHaveBeenLastCalledWith({
        query: { acquire: 'false' },
        body: undefined,
      });
      expect(lock.result.current.isHeld).toBe(true);
    });

    it('should stop renewing once the lock is released', async () => {
      const lock = await renderHeldLock({ pacientId: 7 });
      server.use(mockReleasePacientEditLock({ pacientId: 7 }));
      expect(vi.getTimerCount()).toBe(1);

      await act(() => lock.result.current.release());

      expect(vi.getTimerCount()).toBe(0);
    });

    it('should stop the edit and report the holder when the renewal finds the lock taken', async () => {
      const onLost = vi.fn();
      const lock = await renderHeldLock({ pacientId: 7, onLost });
      server.use(
        mockRenewPacientEditLock({
          pacientId: 7,
          ...mockPacientLockedBy('Horáková Eva'),
        })
      );

      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onLost).toHaveBeenCalledOnce()
      );

      expect(lock.result.current.isHeld).toBe(false);
      expect(lock.result.current.failure).toEqual({
        reason: 'heldByOther',
        holder: 'Horáková Eva',
      });
      expect(vi.getTimerCount()).toBe(0);
    });

    it('should keep the lock when a renewal fails but the lock has not expired yet', async () => {
      const onRenew = vi.fn();
      const onLost = vi.fn();
      const lock = await renderHeldLock({ pacientId: 7, onLost });
      server.use(
        mockRenewPacientEditLock({
          pacientId: 7,
          status: 500,
          maxUsageCount: 3,
          onRequest: onRenew,
        })
      );

      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(1)
      );
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(2)
      );
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(3)
      );

      expect(onLost).not.toHaveBeenCalled();
      expect(lock.result.current.isHeld).toBe(true);
      expect(lock.result.current.failure).toBeUndefined();
    });

    it('should stop the edit as expired and give the lock back after 80 seconds without a renewal', async () => {
      const onRenew = vi.fn();
      const onLost = vi.fn();
      const onRelease = vi.fn();
      const lock = await renderHeldLock({ pacientId: 7, onLost });
      server.use(
        mockRenewPacientEditLock({
          pacientId: 7,
          status: 500,
          maxUsageCount: 4,
          onRequest: onRenew,
        }),
        mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease })
      );

      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(1)
      );
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(2)
      );
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRenew).toHaveBeenCalledTimes(3)
      );
      expect(lock.result.current.isHeld).toBe(true);
      await advanceUntil(RENEWAL_INTERVAL_MS, () =>
        expect(onRelease).toHaveBeenCalledOnce()
      );

      expect(onLost).toHaveBeenCalledOnce();
      expect(lock.result.current.isHeld).toBe(false);
      expect(lock.result.current.failure).toEqual({ reason: 'expired' });
    });
  });
});

async function renderHeldLock({
  pacientId,
  onLost,
}: {
  pacientId: number;
  onLost?: () => void;
}): Promise<LockHook> {
  const lock = renderHookWithProviders(() => usePacientEditLock(), {
    mocks: [mockAcquirePacientEditLock({ pacientId })],
  });
  await act(() => lock.result.current.acquire(pacientId, { onLost }));
  return lock;
}

async function advanceUntil(
  milliseconds: number,
  expectation: () => void
): Promise<void> {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds);
    await vi.waitFor(expectation);
  });
}
