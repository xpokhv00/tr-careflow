import type {
  PlanStatisticsParams,
  PlanStatisticsTyp,
  StatisticsParams,
} from '../../../api/statistics';
import type { DateRange } from '../../../shared/components/DateRangeField/DateRangeField';

const STATISTICS_VIEWS = ['plany', 'workload'] as const;

const PLAN_STATISTICS_TYPY = [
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

export function parseStatisticsView(
  value: string | undefined
): StatisticsView | undefined {
  return STATISTICS_VIEWS.find((view) => view === value);
}

export function parsePlanStatisticsTyp(
  value: string | undefined
): PlanStatisticsTyp | undefined {
  return PLAN_STATISTICS_TYPY.find((typ) => typ === value);
}
