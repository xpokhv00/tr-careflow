export function parseOptionalNumber(value: string): number | undefined {
  return value === '' ? undefined : Number(value);
}
