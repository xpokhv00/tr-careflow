import { isAxiosError } from 'axios';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createUuid } from '../shared/utils/createUuid';
import { getApiErrorLockHolder } from './apiError';
import { apiClient } from './client';
import { pacientEditLockStore } from './pacientEditLockStore';
import type { PacientEditLock } from './pacientEditLockStore';
import type { QueryOf } from './types';

const HTTP_LOCKED = 423;
const REQUEST_TIMEOUT_MS = 8_000;
const RENEWAL_INTERVAL_MS = 20_000;
// The API drops a lock 90 seconds after its last renewal.
const RENEWAL_DEADLINE_MS = 80_000;
const IDLE_STATE: PacientEditLockState = {
  isAcquiring: false,
  isHeld: false,
  failure: undefined,
};

export type PacientEditLockFailure =
  | { reason: 'heldByOther'; holder: string }
  | { reason: 'expired' }
  | { reason: 'busy' }
  | { reason: 'unavailable' };

type PacientEditLockState = {
  isAcquiring: boolean;
  isHeld: boolean;
  failure: PacientEditLockFailure | undefined;
};

type AcquireOptions = {
  onLost?: () => void;
};

type PacientEditLockControl = PacientEditLockState & {
  acquire: (pacientId: number, options?: AcquireOptions) => Promise<boolean>;
  release: () => Promise<void>;
};

type LockController = Pick<PacientEditLockControl, 'acquire' | 'release'> & {
  subscribe: (listener: () => void) => () => void;
  getState: () => PacientEditLockState;
  connect: () => () => void;
};

export function usePacientEditLock(): PacientEditLockControl {
  const [controller] = useState(createLockController);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  useEffect(() => controller.connect(), [controller]);

  return {
    ...state,
    acquire: controller.acquire,
    release: controller.release,
  };
}

function createLockController(): LockController {
  const listeners = new Set<() => void>();
  let state = IDLE_STATE;
  let ownLock: PacientEditLock | undefined;
  let renewalTimer: ReturnType<typeof setInterval> | undefined;
  let notifyLost: (() => void) | undefined;

  const setState = (nextState: PacientEditLockState): void => {
    state = nextState;
    listeners.forEach((listener) => listener());
  };

  const giveUp = (lock: PacientEditLock): boolean => {
    ownLock = undefined;
    clearInterval(renewalTimer);
    return pacientEditLockStore.release(lock);
  };

  const lose = (lock: PacientEditLock, holder: string | undefined): void => {
    giveUp(lock);
    setState({ ...IDLE_STATE, failure: toLossFailure(holder) });
    notifyLost?.();
  };

  const forgetFailure = (): void => {
    if (!ownLock && state.failure) {
      setState({ ...state, failure: undefined });
    }
  };

  const release = async (): Promise<void> => {
    const lock = ownLock;
    if (!lock) {
      return;
    }
    const wasHeld = giveUp(lock);
    setState({ ...state, isAcquiring: false, isHeld: false });
    if (wasHeld) {
      await deleteLock(lock);
    }
  };

  const startRenewal = (lock: PacientEditLock): void => {
    let renewedAt = Date.now();
    renewalTimer = setInterval(() => {
      putLock(lock, { acquire: false }).then(
        () => {
          renewedAt = Date.now();
        },
        (error: unknown) => {
          if (ownLock !== lock) {
            return;
          }
          if (isLockedError(error)) {
            lose(lock, getApiErrorLockHolder(error));
          } else if (Date.now() - renewedAt >= RENEWAL_DEADLINE_MS) {
            lose(lock, undefined);
            void deleteLock(lock);
          }
        }
      );
    }, RENEWAL_INTERVAL_MS);
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    connect: () => {
      // The message about a failed lock belongs to the latest attempt of this
      // browser tab; an older one would contradict an edit that starts now.
      const disconnect =
        pacientEditLockStore.subscribeToAttempts(forgetFailure);
      return () => {
        disconnect();
        void release();
      };
    },
    acquire: async (pacientId, { onLost } = {}) => {
      if (ownLock?.patientId === pacientId) {
        return state.isHeld;
      }
      const lock: PacientEditLock = {
        patientId: pacientId,
        token: createUuid(),
      };
      const isReserved = pacientEditLockStore.reserve(lock, (holder) =>
        lose(lock, holder)
      );
      if (!isReserved) {
        setState({ ...state, failure: { reason: 'busy' } });
        return false;
      }
      ownLock = lock;
      notifyLost = onLost;
      setState({ isAcquiring: true, isHeld: false, failure: undefined });
      try {
        await putLock(lock, { acquire: true });
      } catch (error) {
        if (ownLock === lock) {
          giveUp(lock);
          setState({ ...IDLE_STATE, failure: toAcquireFailure(error) });
        }
        return false;
      }
      if (ownLock !== lock) {
        await deleteLock(lock);
        return false;
      }
      pacientEditLockStore.confirm(lock);
      startRenewal(lock);
      setState({ ...IDLE_STATE, isHeld: true });
      return true;
    },
    release,
  };
}

function putLock(
  lock: PacientEditLock,
  params: QueryOf<'PatientEditLock_Renew'>
): Promise<unknown> {
  return apiClient.put(getLockPath(lock), undefined, {
    params,
    timeout: REQUEST_TIMEOUT_MS,
  });
}

function deleteLock(lock: PacientEditLock): Promise<unknown> {
  return apiClient
    .delete(getLockPath(lock), { timeout: REQUEST_TIMEOUT_MS })
    .catch(() => undefined);
}

function getLockPath({ patientId, token }: PacientEditLock): string {
  return `/pacienti/${patientId}/edit-lock/${token}`;
}

function isLockedError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === HTTP_LOCKED;
}

function toAcquireFailure(error: unknown): PacientEditLockFailure {
  return isLockedError(error)
    ? toLossFailure(getApiErrorLockHolder(error))
    : { reason: 'unavailable' };
}

function toLossFailure(holder: string | undefined): PacientEditLockFailure {
  return holder ? { reason: 'heldByOther', holder } : { reason: 'expired' };
}
