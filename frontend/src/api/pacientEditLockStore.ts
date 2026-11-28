import type { PathOf } from './types';

export type PacientEditLock = PathOf<'PatientEditLock_Renew'>;

type LossListener = (holder: string | undefined) => void;

type AttemptListener = () => void;

type ActiveLock = {
  lock: PacientEditLock;
  isConfirmed: boolean;
  onLost: LossListener;
};

export const pacientEditLockStore = {
  get: (): PacientEditLock | undefined =>
    activeLock?.isConfirmed ? activeLock.lock : undefined,
  reserve: (lock: PacientEditLock, onLost: LossListener): boolean => {
    attemptListeners.forEach((listener) => listener());
    if (activeLock) {
      return false;
    }
    activeLock = { lock, isConfirmed: false, onLost };
    return true;
  },
  confirm: (lock: PacientEditLock): void => {
    if (activeLock?.lock === lock) {
      activeLock = { ...activeLock, isConfirmed: true };
    }
  },
  release: (lock: PacientEditLock): boolean => {
    if (activeLock?.lock !== lock) {
      return false;
    }
    const wasConfirmed = activeLock.isConfirmed;
    activeLock = undefined;
    return wasConfirmed;
  },
  reportLost: (token: string, holder: string | undefined): void => {
    if (activeLock?.lock.token === token) {
      activeLock.onLost(holder);
    }
  },
  clear: (): void => {
    activeLock = undefined;
  },
  subscribeToAttempts: (listener: AttemptListener): (() => void) => {
    attemptListeners.add(listener);
    return () => attemptListeners.delete(listener);
  },
} as const;

const attemptListeners = new Set<AttemptListener>();

let activeLock: ActiveLock | undefined;
