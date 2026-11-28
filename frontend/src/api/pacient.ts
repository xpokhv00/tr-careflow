import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { PagedResult, PacientDto, PacientDetailDto } from './types'

export interface CreatePacientRequest {
  rodneCislo: string
  lastName: string
  firstName: string
}

export function usePacientDetail(id?: string) {
  return useQuery({
    queryKey: ['pacienti', id],
    queryFn: ({ signal }) => api.get<PacientDetailDto>(`/pacienti/${id}`, { signal }).then(r => r.data),
    enabled: !!id
  })
}

export function usePacientPickerList() {
  return useQuery({
    queryKey: ['pacienti-picker'],
    queryFn: () => api.get<PagedResult<PacientDto>>('/pacienti', { params: { pageSize: 500 } }).then(r => r.data.items)
  })
}

export function useCreatePacient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePacientRequest) => api.post<PacientDto>('/pacienti', data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pacienti'] })
  })
}
