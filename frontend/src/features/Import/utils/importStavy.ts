import type { ImportStav } from '../../../api/import';

export const IMPORT_STAVY = [
  'Prijato',
  'Zpracovano',
  'Duplicita',
  'Zamitnuto',
  'Chyba',
] as const satisfies ReadonlyArray<ImportStav>;

export function parseImportStav(value: string): ImportStav | undefined {
  return IMPORT_STAVY.find((stav) => stav === value);
}
