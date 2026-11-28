import type { ImportZaznam } from '../../../api/import';

export function getImportZaznamId({
  importZaznamID,
}: Pick<ImportZaznam, 'importZaznamID'>): string {
  return String(importZaznamID);
}
