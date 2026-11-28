import { useQuery } from '@tanstack/react-query'
import api from './client'
import type { LuDashboardDto } from './types'

export function useLuDashboard(date: string) {
  return useQuery({
    queryKey: ['lu-dashboard', date],
    queryFn: ({ signal }) => api.get<LuDashboardDto>('/lu-dashboard', { params: { date }, signal })
      .then(response => response.data)
  })
}
