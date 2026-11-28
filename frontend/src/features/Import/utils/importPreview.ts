import type { ImportZaznam } from '../../../api/import';

export type ImportPreview =
  'newPacient' | 'newSerie' | 'newKurz' | 'existingSerie';

export function getImportPreview({
  pacientExistuje,
  serieExistuje,
  kurzExistuje,
}: Pick<
  ImportZaznam,
  'pacientExistuje' | 'serieExistuje' | 'kurzExistuje'
>): ImportPreview {
  if (!pacientExistuje) {
    return 'newPacient';
  }
  if (!serieExistuje) {
    return 'newSerie';
  }
  return kurzExistuje ? 'existingSerie' : 'newKurz';
}
