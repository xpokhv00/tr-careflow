const DIACRITICS_PATTERN = /\p{Diacritic}/gu;

export function matchesSearch(text: string, search: string): boolean {
  return normalize(text).includes(normalize(search));
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(DIACRITICS_PATTERN, '')
    .toLocaleLowerCase()
    .trim();
}
