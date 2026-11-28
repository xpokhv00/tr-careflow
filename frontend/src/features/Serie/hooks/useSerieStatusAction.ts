import { useState } from 'react';
import { useArchiveSerie, useRestoreSerie } from '../../../api/serie';
import type { SerieListItem } from '../../../api/serie';

export type SerieStatusAction = {
  target: SerieListItem | undefined;
  isPending: boolean;
  hasError: boolean;
  request: (serie: SerieListItem) => void;
  confirm: () => void;
  cancel: () => void;
};

export function useSerieStatusAction(
  onStatusChanged?: (serie: SerieListItem) => void
): SerieStatusAction {
  const [target, setTarget] = useState<SerieListItem>();
  const archive = useArchiveSerie();
  const restore = useRestoreSerie();
  const mutation = target?.archivovano ? restore : archive;

  return {
    target,
    isPending: mutation.isPending,
    hasError: mutation.isError,
    request: (serie) => {
      archive.reset();
      restore.reset();
      setTarget(serie);
    },
    confirm: () => {
      if (!target || mutation.isPending) {
        return;
      }
      mutation.mutate(target.serieID, {
        onSuccess: () => {
          onStatusChanged?.(target);
          setTarget(undefined);
        },
      });
    },
    cancel: () => setTarget(undefined),
  };
}
