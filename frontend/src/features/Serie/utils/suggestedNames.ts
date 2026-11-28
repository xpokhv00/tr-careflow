import type { Kurz } from '../../../api/kurz';
import type { SerieListItem } from '../../../api/serie';
import { getNextIdentifier } from '../../../shared/utils/getNextIdentifier';

const SERIE_NAME_PREFIX = 'C';
const KURZ_NUMBER_SEPARATOR = '.';

export function getNextSerieName(
  series: Array<Pick<SerieListItem, 'name'>>
): string {
  return getNextIdentifier(SERIE_NAME_PREFIX, series);
}

export function getNextKurzName(
  serieName: string,
  kurzy: Array<Pick<Kurz, 'name'>>
): string {
  return getNextIdentifier(
    `${serieName.trim()}${KURZ_NUMBER_SEPARATOR}`,
    kurzy
  );
}
