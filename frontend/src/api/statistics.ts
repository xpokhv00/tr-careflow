import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { QueryOf, Schemas } from './types';

const DEFAULT_PLAN_STATISTICS_TYP: PlanStatisticsTyp = 'Fyzici';

const STATISTICS_KEYS = {
  summary: (params: StatisticsParams) =>
    ['statistics', 'summary', params] as const,
  plany: (params: PlanStatisticsParams) =>
    ['statistics', 'plany', params] as const,
} as const;

export type StatItem = Schemas['StatItem'];

export type Statistics = Schemas['StatisticsDto'];

export type StatisticsParams = QueryOf<'Statistics_Get'>;

export type PlanStatisticsTyp = Schemas['PlanStatisticsTyp'];

export type PlanStatRow = Schemas['PlanStatRow'];

export type PlanStatistics = Schemas['PlanStatisticsDto'];

export type PlanStatisticsParams = QueryOf<'Statistics_GetPlany'>;

export function useStatistics(
  params: StatisticsParams
): UseQueryResult<Statistics> {
  return useQuery({
    queryKey: STATISTICS_KEYS.summary(params),
    queryFn: () =>
      apiClient.get<Statistics>('/statistics', { params }).then(getData),
  });
}

export function usePlanStatistics(
  params: PlanStatisticsParams
): UseQueryResult<PlanStatistics> {
  const requestParams: PlanStatisticsParams = {
    ...params,
    typ: params.typ ?? DEFAULT_PLAN_STATISTICS_TYP,
  };
  return useQuery({
    queryKey: STATISTICS_KEYS.plany(requestParams),
    queryFn: () =>
      apiClient
        .get<PlanStatistics>('/statistics/plany', { params: requestParams })
        .then(getData),
  });
}
