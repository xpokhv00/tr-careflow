import { useState } from 'react';
import { usePacientEditLock } from '../../../api/pacientEditLock';
import type { PacientEditLockFailure } from '../../../api/pacientEditLock';
import { useArchiveSerie, useRestoreSerie } from '../../../api/serie';
import type { SerieListItem } from '../../../api/serie';

export type SerieStatusAction = {
  target: SerieListItem | undefined;
  isPending: boolean;
  hasError: boolean;
  isLocking: boolean;
  lockFailure: PacientEditLockFailure | undefined;
  request: (serie: SerieListItem) => Promise<void>;
  confirm: () => void;
  cancel: () => void;
};

export function useSerieStatusAction(
  onStatusChanged?: (serie: SerieListItem) => void
): SerieStatusAction {
  const [target, setTarget] = useState<SerieListItem>();
  const editLock = usePacientEditLock();
  const archive = useArchiveSerie();
  const restore = useRestoreSerie();
  const mutation = target?.archivovano ? restore : archive;

  const close = (): void => {
    setTarget(undefined);
    void editLock.release();
  };

  return {
    target,
    isPending: mutation.isPending,
    hasError: mutation.isError,
    isLocking: editLock.isAcquiring,
    lockFailure: editLock.failure,
    request: async (serie) => {
      archive.reset();
      restore.reset();
      const isLocked = await editLock.acquire(serie.pacientID, {
        onLost: () => setTarget(undefined),
      });
      if (isLocked) {
        setTarget(serie);
      }
    },
    confirm: () => {
      if (!target || mutation.isPending) {
        return;
      }
      mutation.mutate(target.serieID, {
        onSuccess: () => {
          onStatusChanged?.(target);
          close();
        },
      });
    },
    cancel: close,
  };
}
