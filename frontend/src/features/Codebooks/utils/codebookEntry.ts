import type {
  Lokalita,
  SaveLokalitaRequest,
  SaveTechnikaRequest,
  SaveUrychlovacRequest,
  Technika,
  Urychlovac,
} from '../../../api/codebooks';

const PLANNING_DAYS_PATTERN = /^\d+$/;

export type CodebookEntry = Pick<Technika, 'name' | 'note' | 'aktivni'> &
  Partial<Pick<Technika, 'planningDays' | 'requiresVerification'>> &
  Pick<Urychlovac, 'externalID'> & {
    id: number;
  };

export type CodebookFormValues = {
  name: string;
  note: string;
  aktivni: boolean;
  planningDays: string;
  requiresVerification: boolean;
};

type SaveEntryRequest = SaveLokalitaRequest & SaveUrychlovacRequest;

export function toUrychlovacEntry(urychlovac: Urychlovac): CodebookEntry {
  return {
    id: urychlovac.urychlovacID,
    name: urychlovac.name,
    externalID: urychlovac.externalID,
    note: urychlovac.note,
    aktivni: urychlovac.aktivni,
  };
}

export function toLokalitaEntry(lokalita: Lokalita): CodebookEntry {
  return {
    id: lokalita.lokalitaID,
    name: lokalita.name,
    note: lokalita.note,
    aktivni: lokalita.aktivni,
  };
}

export function toTechnikaEntry(technika: Technika): CodebookEntry {
  return {
    id: technika.technikaID,
    name: technika.name,
    note: technika.note,
    aktivni: technika.aktivni,
    planningDays: technika.planningDays,
    requiresVerification: technika.requiresVerification,
  };
}

export function getEntryLabel({ name, externalID }: CodebookEntry): string {
  return name.trim() || (externalID ?? '');
}

export function toCodebookFormValues(
  entry: CodebookEntry | undefined
): CodebookFormValues {
  return {
    name: entry?.name ?? '',
    note: entry?.note ?? '',
    aktivni: entry?.aktivni ?? true,
    planningDays: entry?.planningDays?.toString() ?? '',
    requiresVerification: entry?.requiresVerification ?? false,
  };
}

export function isPlanningDaysValid(planningDays: string): boolean {
  return planningDays === '' || PLANNING_DAYS_PATTERN.test(planningDays);
}

export function isCodebookFormValid(values: CodebookFormValues): boolean {
  return values.name.trim() !== '' && isPlanningDaysValid(values.planningDays);
}

export function toSaveEntryRequest(
  values: CodebookFormValues,
  id: number | undefined
): SaveEntryRequest {
  return {
    id,
    name: values.name.trim(),
    note: values.note || null,
    aktivni: values.aktivni,
  };
}

export function toSaveTechnikaRequest(
  values: CodebookFormValues,
  id: number | undefined
): SaveTechnikaRequest {
  return {
    ...toSaveEntryRequest(values, id),
    planningDays:
      values.planningDays === '' ? null : Number(values.planningDays),
    requiresVerification: values.requiresVerification,
  };
}
