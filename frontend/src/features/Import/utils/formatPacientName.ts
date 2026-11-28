import type { ImportZaznam } from '../../../api/import';

export function formatPacientName({
  lastName,
  firstName,
}: Pick<ImportZaznam, 'lastName' | 'firstName'>): string {
  return `${lastName} ${firstName}`.trim();
}
