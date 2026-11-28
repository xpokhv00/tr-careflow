import { useQuery } from '@tanstack/react-query'
import api from './client'
import type { StatisticsDto } from './types'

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
