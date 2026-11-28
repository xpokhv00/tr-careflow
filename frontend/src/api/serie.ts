import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { PagedResult, SerieListItemDto, SerieDetailDto } from './types'
import { normalizeRodneCisloSearch } from '../rodneCislo'

export interface CreateSerieRequest {
  pacientId: number
  name: string
  ctSimDatum?: string | null
}

export function useCreateSerie() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateSerieRequest) => api.post<SerieDetailDto>('/serie', data).then(r => r.data),
    onSuccess: (_, { pacientId }) => {
      void qc.invalidateQueries({ queryKey: ['serie'] })
      void qc.invalidateQueries({ queryKey: ['pacienti', String(pacientId)] })
    }
  })
}

export interface UpdateSerieRequest {
  name: string
  ctSimDatum?: string | null
  stazeniUzivatelId?: number | null
  stazenoDatumCas?: string | null
  konturaceUzivatelId?: number | null
  konturaceDatumCas?: string | null
  zahajeniDatum?: string | null
  zakresleniDatum?: string | null
  planovaniUzivatelId?: number | null
  planovaniDatumCas?: string | null
  preserveFyzikStages?: boolean
  preserveZakresleni?: boolean
  preserveZahajeni?: boolean
  note?: string | null
}

export interface SerieListParams {
  page?: number
  pageSize?: number
  search?: string
  sortBy?: string
  sortDesc?: boolean
  archivovano?: boolean
  pacientId?: number
  planovaniUzivatelId?: number
  stazeniUzivatelId?: number
  konturaceUzivatelId?: number
  zahajeniOd?: string
  zahajeniDo?: string
  ctSimOd?: string
  ctSimDo?: string
  zakresleniOd?: string
  zakresleniDo?: string
  kPlanovani?: boolean
  urgentOvs?: boolean
}

export function useSerieList(params: SerieListParams = {}) {
  const queryParams = { ...params, search: normalizeRodneCisloSearch(params.search) }
  return useQuery({
    queryKey: ['serie', queryParams],
    queryFn: () => api.get<PagedResult<SerieListItemDto>>('/serie', { params: queryParams }).then(r => r.data)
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
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['serie'] }),
      qc.invalidateQueries({ queryKey: ['pacienti'] }),
      qc.invalidateQueries({ queryKey: ['archiv'] }),
    ])
  })
}

export function useRestoreSerie() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.post(`/serie/${id}/restore`),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['serie'] }),
      qc.invalidateQueries({ queryKey: ['pacienti'] }),
      qc.invalidateQueries({ queryKey: ['archiv'] }),
    ])
  })
}

export function useUpdateSerie() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSerieRequest }) =>
      api.put<SerieDetailDto>(`/serie/${id}`, data).then(r => r.data),
    onSuccess: ({ pacientID }) => Promise.all([
      qc.invalidateQueries({ queryKey: ['serie'] }),
      qc.invalidateQueries({ queryKey: ['pacienti', String(pacientID)] })
    ])
  })
}

export type SerieWorkflowStage = 'stazeni' | 'zakresleni' | 'planovani' | 'zahajeni'

export function useRecordSerieStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage, plannedAt }: { id: number; stage: SerieWorkflowStage; plannedAt?: string }) =>
      api.post(`/serie/${id}/workflow/${stage}`, { plannedAt }),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['serie'] }),
      qc.invalidateQueries({ queryKey: ['pacienti'] })
    ])
  })
}
