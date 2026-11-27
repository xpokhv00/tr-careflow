import { useQuery } from '@tanstack/react-query'
import api from './client'
import type { UzivatelDto, LokalitaDto, TechnikaDto, UrychlovacDto } from './types'

export function useUzivatele(role?: 'Lekar' | 'Fyzik') {
  return useQuery({
    queryKey: ['uzivatele', role],
    queryFn: () => api.get<UzivatelDto[]>('/codebooks/uzivatele', { params: { aktivni: true, role } }).then(r => r.data)
  })
}

export function useLokality() {
  return useQuery({
    queryKey: ['lokality'],
    queryFn: () => api.get<LokalitaDto[]>('/codebooks/lokality', { params: { aktivni: true } }).then(r => r.data)
  })
}

export function useTechniky() {
  return useQuery({
    queryKey: ['techniky'],
    queryFn: () => api.get<TechnikaDto[]>('/codebooks/techniky', { params: { aktivni: true } }).then(r => r.data)
  })
}

export function useUrychlovace() {
  return useQuery({
    queryKey: ['urychlovace'],
    queryFn: () => api.get<UrychlovacDto[]>('/codebooks/urychlovace', { params: { aktivni: true } }).then(r => r.data)
  })
}
