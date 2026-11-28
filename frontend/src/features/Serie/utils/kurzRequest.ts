import type { Technika } from '../../../api/codebooks';
import type { Kurz, UpdateKurzRequest } from '../../../api/kurz';

export type KurzChanges = Partial<
  Pick<
    Kurz,
    | 'name'
    | 'lokalitaID'
    | 'technikaID'
    | 'urychlovacID'
    | 'naplanovano'
    | 'overeno'
    | 'note'
  >
>;

export function toUpdateKurzRequest(
  kurz: Kurz,
  changes: KurzChanges,
  techniky: Array<Technika>
): UpdateKurzRequest {
  const changed = { ...kurz, ...changes };
  return {
    kurzId: changed.kurzID,
    name: changed.name,
    lokalitaId: changed.lokalitaID ?? null,
    technikaId: changed.technikaID ?? null,
    urychlovacId: changed.urychlovacID ?? null,
    naplanovano: changed.naplanovano,
    overeno:
      changed.overeno && requiresVerification(changed.technikaID, techniky),
    note: changed.note || null,
  };
}

export function requiresVerification(
  technikaId: number | undefined,
  techniky: Array<Technika>
): boolean {
  return (
    techniky.find((technika) => technika.technikaID === technikaId)
      ?.requiresVerification ?? false
  );
}
