import type { ImportDavka } from '../../../api/import';

export function getReloadableDavkaIds(davky: Array<ImportDavka>): Set<number> {
  const seenFiles = new Set<string>();
  const reloadableIds = new Set<number>();
  davky.forEach(({ importDavkaID, davkaID, typ, stav }) => {
    const isLatestOfFile = !seenFiles.has(davkaID);
    seenFiles.add(davkaID);
    if (isLatestOfFile && typ === 'CSV' && stav !== 'Prijato') {
      reloadableIds.add(importDavkaID);
    }
  });
  return reloadableIds;
}
