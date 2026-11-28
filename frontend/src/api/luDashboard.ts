import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { QueryOf, Schemas } from './types';

export const LU_DASHBOARD_KEYS = {
  all: ['luDashboard'],
  day: (params: LuDashboardParams) => ['luDashboard', 'day', params] as const,
} as const;

export type LuDashboard = Schemas['LuDashboardDto'];

export type LuDashboardKpis = Schemas['LuDashboardKpisDto'];

export type LuDashboardMachine = Schemas['LuDashboardMachineDto'];

export type LuDashboardDay = Schemas['LuDashboardDayDto'];

type LuDashboardParams = QueryOf<'LuDashboard_Get'>;

export function useLuDashboard(
  params: LuDashboardParams
): UseQueryResult<LuDashboard> {
  return useQuery({
    queryKey: LU_DASHBOARD_KEYS.day(params),
    queryFn: ({ signal }) =>
      apiClient
        .get<LuDashboard>('/lu-dashboard', { params, signal })
        .then(getData),
  });
}
