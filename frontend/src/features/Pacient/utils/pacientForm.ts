import type { CreatePacientRequest } from '../../../api/pacient';

const RODNE_CISLO_PATTERN = /^\d{10}$/;
const RODNE_CISLO_SEPARATOR_PATTERN = /[\s/]/g;

export const EMPTY_PACIENT_FORM = {
  rodneCislo: '',
  lastName: '',
  firstName: '',
} as const satisfies PacientFormValues;

export type PacientFormValues = {
  rodneCislo: string;
  lastName: string;
  firstName: string;
};

export function isRodneCisloValid(rodneCislo: string): boolean {
  return RODNE_CISLO_PATTERN.test(normalizeRodneCislo(rodneCislo));
}

export function isPacientFormValid(values: PacientFormValues): boolean {
  return (
    isRodneCisloValid(values.rodneCislo) &&
    values.lastName.trim() !== '' &&
    values.firstName.trim() !== ''
  );
}

export function toCreatePacientRequest(
  values: PacientFormValues
): CreatePacientRequest {
  return {
    rodneCislo: normalizeRodneCislo(values.rodneCislo),
    lastName: values.lastName.trim(),
    firstName: values.firstName.trim(),
  };
}

function normalizeRodneCislo(rodneCislo: string): string {
  return rodneCislo.replace(RODNE_CISLO_SEPARATOR_PATTERN, '');
}
