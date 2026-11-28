const DIGITS_PATTERN = /^\d+$/;

type NamedRecord = {
  name: string;
};

export function getNextIdentifier(
  prefix: string,
  records: ReadonlyArray<NamedRecord>
): string {
  const normalizedPrefix = prefix.toUpperCase();
  // The numbers are typed in by people; BigInt keeps even an absurdly long one exact.
  const highest = records
    .map(({ name }) => name.trim().toUpperCase())
    .filter((name) => name.startsWith(normalizedPrefix))
    .map((name) => name.slice(prefix.length))
    .filter((suffix) => DIGITS_PATTERN.test(suffix))
    .map(BigInt)
    .reduce((max, number) => (number > max ? number : max), 0n);
  return `${prefix}${highest + 1n}`;
}
