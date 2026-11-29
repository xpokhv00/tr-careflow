import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { KurzDto } from './types'

export interface CreateKurzRequest {
  serieId: number
  name: string
  lokalitaId?: number | null
  technikaId?: number | null
  urychlovacId?: number | null
  naplanovano: boolean
  overeno: boolean
  note?: string | null
  pocetFrakci?: number | null
}

export interface UpdateKurzRequest {
  kurzId: number
  name: string
  lokalitaId?: number | null
  technikaId?: number | null
  urychlovacId?: number | null
  naplanovano: boolean
  overeno: boolean
  note?: string | null
  pocetFrakci?: number | null
}

export function useKurzList(serieId: number, archived = false) {
  return useQuery({
    queryKey: ['kurzy', serieId, archived],
    queryFn: () => api.get<KurzDto[]>(`/serie/${serieId}/kurzy`, { params: { archived } }).then(r => r.data),
    enabled: serieId > 0
  })
}

function useKurzInvalidate(serieId: number) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['kurzy', serieId] })
    qc.invalidateQueries({ queryKey: ['serie', serieId] })
  }
}

export function useCreateKurz(serieId: number) {
  const invalidate = useKurzInvalidate(serieId)
  return useMutation({
    mutationFn: (data: CreateKurzRequest) => api.post<KurzDto>(`/serie/${serieId}/kurzy`, data).then(r => r.data),
    onSuccess: invalidate
  })
}

export function useUpdateKurz(serieId: number) {
  const invalidate = useKurzInvalidate(serieId)
  return useMutation({
    mutationFn: (data: UpdateKurzRequest) =>
      api.put<KurzDto>(`/serie/${serieId}/kurzy/${data.kurzId}`, data).then(r => r.data),
    onSuccess: invalidate
  })
}

export function useDeleteKurz(serieId: number) {
  const invalidate = useKurzInvalidate(serieId)
  return useMutation({
    mutationFn: (kurzId: number) => api.delete(`/serie/${serieId}/kurzy/${kurzId}`),
    onSuccess: invalidate
  })
}

export function useRestoreKurz(serieId: number) {
  const invalidate = useKurzInvalidate(serieId)
  return useMutation({
    mutationFn: (kurzId: number) => api.post(`/serie/${serieId}/kurzy/${kurzId}/restore`),
    onSuccess: invalidate
  })
}
