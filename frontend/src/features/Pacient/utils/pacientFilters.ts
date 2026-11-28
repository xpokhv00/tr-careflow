import type { SerieListParams } from '../../../api/serie';
import type { DateRange } from '../../../shared/components/DateRangeField/DateRangeField';
import { getArchivovanoFilter } from '../../Serie/utils/serieFilters';
import type {
  SeriePaging,
  SerieStavFilter,
} from '../../Serie/utils/serieFilters';

export const DEFAULT_PACIENT_FILTERS = {
  search: '',
  stav: 'all',
  stazeniUzivatelId: undefined,
  konturaceUzivatelId: undefined,
  planovaniUzivatelId: undefined,
  ctSim: { from: undefined, to: undefined },
  zahajeni: { from: undefined, to: undefined },
  zakresleni: { from: undefined, to: undefined },
} as const satisfies PacientFilterValues;

export type PacientFilterValues = {
  search: string;
  stav: SerieStavFilter;
  stazeniUzivatelId: number | undefined;
  konturaceUzivatelId: number | undefined;
  planovaniUzivatelId: number | undefined;
  ctSim: DateRange;
  zahajeni: DateRange;
  zakresleni: DateRange;
};

export function toPacientListParams(
  filters: PacientFilterValues,
  { page, pageSize }: SeriePaging
): SerieListParams {
  return {
    page,
    pageSize,
    search: filters.search || undefined,
    archivovano: getArchivovanoFilter(filters.stav),
    stazeniUzivatelId: filters.stazeniUzivatelId,
    konturaceUzivatelId: filters.konturaceUzivatelId,
    planovaniUzivatelId: filters.planovaniUzivatelId,
    ctSimOd: filters.ctSim.from,
    ctSimDo: filters.ctSim.to,
    zahajeniOd: filters.zahajeni.from,
    zahajeniDo: filters.zahajeni.to,
    zakresleniOd: filters.zakresleni.from,
    zakresleniDo: filters.zakresleni.to,
  };
}
