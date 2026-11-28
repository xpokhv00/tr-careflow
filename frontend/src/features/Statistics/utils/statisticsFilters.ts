import type {
  PlanStatisticsParams,
  PlanStatisticsTyp,
  StatisticsParams,
} from '../../../api/statistics';
import type { DateRange } from '../../../shared/components/DateRangeField/DateRangeField';

export const STATISTICS_VIEWS = ['plany', 'workload'] as const;

export const PLAN_STATISTICS_TYPY = [
  'Fyzici',
  'Lekari',
] as const satisfies ReadonlyArray<PlanStatisticsTyp>;

export const DEFAULT_STATISTICS_FILTERS = {
  zahajeni: { from: undefined, to: undefined },
  view: 'plany',
  typ: 'Fyzici',
} as const satisfies StatisticsFilterValues;

type StatisticsView = (typeof STATISTICS_VIEWS)[number];

export type StatisticsFilterValues = {
  zahajeni: DateRange;
  view: StatisticsView;
  typ: PlanStatisticsTyp;
};

export function toStatisticsParams({ from, to }: DateRange): StatisticsParams {
  return { zahajeniOd: from, zahajeniDo: to };
}

export function toPlanStatisticsParams(
  { from, to }: DateRange,
  typ: PlanStatisticsTyp
): PlanStatisticsParams {
  return { od: from, doDate: to, typ };
}

export function hasZahajeniFilter({ from, to }: DateRange): boolean {
  return from !== undefined || to !== undefined;
}
