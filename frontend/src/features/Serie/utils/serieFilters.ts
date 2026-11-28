import type { SerieListParams } from '../../../api/serie';
import type { DateRange } from '../../../shared/components/DateRangeField/DateRangeField';

export const DEFAULT_SERIE_FILTERS = {
  search: '',
  stav: 'active',
  stazeniUzivatelId: undefined,
  planovaniUzivatelId: undefined,
  zahajeni: { from: undefined, to: undefined },
  kPlanovani: false,
  urgentOvs: false,
} as const satisfies SerieFilterValues;

export type SerieStavFilter = 'active' | 'all' | 'archived';

export type SerieFilterValues = {
  search: string;
  stav: SerieStavFilter;
  stazeniUzivatelId: number | undefined;
  planovaniUzivatelId: number | undefined;
  zahajeni: DateRange;
  kPlanovani: boolean;
  urgentOvs: boolean;
};

export type SeriePaging = {
  page: number;
  pageSize: number;
};

export function toSerieListParams(
  filters: SerieFilterValues,
  { page, pageSize }: SeriePaging
): SerieListParams {
  return {
    page,
    pageSize,
    search: filters.search || undefined,
    archivovano: getArchivovanoFilter(filters.stav),
    stazeniUzivatelId: filters.stazeniUzivatelId,
    planovaniUzivatelId: filters.planovaniUzivatelId,
    zahajeniOd: filters.zahajeni.from,
    zahajeniDo: filters.zahajeni.to,
    kPlanovani: filters.kPlanovani || undefined,
    urgentOvs: filters.urgentOvs || undefined,
  };
}

export function getArchivovanoFilter(
  stav: SerieStavFilter
): boolean | undefined {
  if (stav === 'all') {
    return undefined;
  }
  return stav === 'archived';
}
