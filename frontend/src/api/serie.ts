import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { PagedResult, SerieListItemDto, SerieDetailDto } from './types'

export interface SerieListParams {
  page?: number
  pageSize?: number
  search?: string
  sortBy?: string
  sortDesc?: boolean
  archivovano?: boolean
  pacientId?: number
  planovaniUzivatelId?: number
}

export function useSerieList(params: SerieListParams = {}) {
  return useQuery({
    queryKey: ['serie', params],
    queryFn: () => api.get<PagedResult<SerieListItemDto>>('/serie', { params }).then(r => r.data)
  })
}

export function useSerieDetail(id: number) {
  return useQuery({
    queryKey: ['serie', id],
    queryFn: () => api.get<SerieDetailDto>(`/serie/${id}`).then(r => r.data),
    enabled: id > 0
  })
}

export function useArchiveSerie() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.post(`/serie/${id}/archive`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['serie'] })
  })
}

export function useRestoreSerie() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.post(`/serie/${id}/restore`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['serie'] })
  })
}
