import { DEFAULT_LANGUAGE } from '../../i18n/constants';

const COLLATOR = new Intl.Collator(DEFAULT_LANGUAGE, { numeric: true });

export type ComparableValue = string | number | undefined;

export function compareValues(
  first: ComparableValue,
  second: ComparableValue
): number {
  if (typeof first === 'number' && typeof second === 'number') {
    return first - second;
  }
  return COLLATOR.compare(String(first ?? ''), String(second ?? ''));
}
