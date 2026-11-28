import { useQuery } from '@tanstack/react-query'
import api from './client'
import type { StatisticsDto, PlanStatisticsDto } from './types'

export interface StatisticsParams {
  zahajeniOd?: string
  zahajeniDo?: string
}

export function useStatistics(params: StatisticsParams = {}) {
  return useQuery({
    queryKey: ['statistics', params],
    queryFn: () => api.get<StatisticsDto>('/statistics', { params }).then(r => r.data)
  })
}

export interface PlanStatisticsParams {
  od?: string
  doDate?: string
  typ?: 'fyzici' | 'lekari'
}

export function usePlanStatistics(params: PlanStatisticsParams = {}) {
  return useQuery({
    queryKey: ['plan-statistics', params],
    queryFn: () => api.get<PlanStatisticsDto>('/statistics/plany', {
      params: { od: params.od, doDate: params.doDate, typ: params.typ ?? 'fyzici' }
    }).then(r => r.data)
  })
}
