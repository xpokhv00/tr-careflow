const RANDOM_BYTE_COUNT = 16;
const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;
const UUID_GROUPS_PATTERN = /^(.{8})(.{4})(.{4})(.{4})(.{12})$/;

export function createUuid(): string {
  // randomUUID exists only in secure contexts (HTTPS, localhost);
  // getRandomValues also works when the application is served over plain HTTP.
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_BYTE_COUNT));
  return Array.from(bytes, toHexByte)
    .join('')
    .replace(UUID_GROUPS_PATTERN, '$1-$2-$3-$4-$5');
}

function toHexByte(byte: number): string {
  return byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, '0');
}
