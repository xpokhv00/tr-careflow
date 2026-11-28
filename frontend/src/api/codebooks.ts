import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { UzivatelDto, LokalitaDto, TechnikaDto, UrychlovacDto } from './types'

export function useUzivatele(role?: 'Lekar' | 'Fyzik') {
  return useQuery({
    queryKey: ['uzivatele', role],
    queryFn: () => api.get<UzivatelDto[]>('/codebooks/uzivatele', { params: { aktivni: true, role } }).then(r => r.data)
  })
}

export function useLokality(aktivni?: boolean) {
  return useQuery({
    queryKey: ['lokality', aktivni],
    queryFn: () => api.get<LokalitaDto[]>('/codebooks/lokality', { params: aktivni !== undefined ? { aktivni } : {} }).then(r => r.data)
  })
}

export function useTechniky(aktivni?: boolean) {
  return useQuery({
    queryKey: ['techniky', aktivni],
    queryFn: () => api.get<TechnikaDto[]>('/codebooks/techniky', { params: aktivni !== undefined ? { aktivni } : {} }).then(r => r.data)
  })
}

export function useUrychlovace(aktivni?: boolean, { includeUnnamed = false } = {}) {
  return useQuery({
    queryKey: ['urychlovace', aktivni],
    queryFn: () => api.get<UrychlovacDto[]>('/codebooks/urychlovace', { params: aktivni !== undefined ? { aktivni } : {} }).then(r => r.data),
    select: includeUnnamed ? undefined : machines => machines.filter(machine => machine.name.trim())
  })
}

export function useSaveUrychlovac() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { id?: number; name: string; note?: string; aktivni: boolean }) =>
      data.id
        ? api.put<UrychlovacDto>(`/codebooks/urychlovace/${data.id}`, data).then(r => r.data)
        : api.post<UrychlovacDto>('/codebooks/urychlovace', data).then(r => r.data),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['urychlovace'] }),
      qc.invalidateQueries({ queryKey: ['lu-dashboard'] })
    ])
  })
}

export function useSaveTechnika() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { id?: number; name: string; note?: string; planningDays?: number; aktivni: boolean; requiresVerification: boolean }) =>
      data.id
        ? api.put<TechnikaDto>(`/codebooks/techniky/${data.id}`, data).then(r => r.data)
        : api.post<TechnikaDto>('/codebooks/techniky', data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['techniky'] })
  })
}

export function useSaveLokalita() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { id?: number; name: string; note?: string; aktivni: boolean }) =>
      data.id
        ? api.put<LokalitaDto>(`/codebooks/lokality/${data.id}`, data).then(r => r.data)
        : api.post<LokalitaDto>('/codebooks/lokality', data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lokality'] })
  })
}
