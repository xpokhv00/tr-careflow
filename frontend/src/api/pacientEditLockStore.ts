import type { PathOf } from './types';

export type PacientEditLock = PathOf<'PatientEditLock_Renew'>;

type LossListener = (holder: string | undefined) => void;

type ActiveLock = {
  lock: PacientEditLock;
  isConfirmed: boolean;
  onLost: LossListener;
};

export const pacientEditLockStore = {
  get: (): PacientEditLock | undefined =>
    activeLock?.isConfirmed ? activeLock.lock : undefined,
  isFree: (): boolean => activeLock === undefined,
  reserve: (lock: PacientEditLock, onLost: LossListener): void => {
    activeLock = { lock, isConfirmed: false, onLost };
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
} as const;

let activeLock: ActiveLock | undefined;
