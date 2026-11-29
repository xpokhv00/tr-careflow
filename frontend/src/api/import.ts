import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { PagedResult } from './types'

export type ImportStav = 'Prijato' | 'Zpracovano' | 'Duplicita' | 'Zamitnuto' | 'Chyba'

export interface ImportZaznamDto {
  importZaznamID: number
  zdroj: string
  davkaID: string
  importDavkaID?: number
  rodneCislo: string
  lastName: string
  firstName: string
  courseId: string
  ctSimDatum?: string
  stav: ImportStav
  vysledek?: string
  prijatoDatumCas: string
  zpracovanoDatumCas?: string
  zpracovalKym?: string
  pacientID?: number
  serieID?: number
  pacientExistuje: boolean
  serieExistuje: boolean
  kurzExistuje: boolean
  /** Serie the course belongs to ("C2.1" → "C2"). */
  serie: string
}

export interface ImportDavkaDto {
  importDavkaID: number
  zdroj: string
  typ: 'API' | 'CSV'
  davkaID: string
  prijatoDatumCas: string
  stav: 'Prijato' | 'CastecneChyba' | 'Chyba'
  pocetZaznamu: number
  pocetNovych: number
  pocetAktualizovanych: number
  pocetIgnorovanych: number
  pocetChyb: number
  chyba?: string
  souborAkce?: string
  pocetCekajicich: number
}

export interface ImportZpracovaniVysledekDto {
  importZaznamID: number
  stav: ImportStav | 'NotFound'
  vysledek?: string
  pacientID?: number
  serieID?: number
}

const KEY = ['importy']

export function useImportList(stav?: string) {
  return useQuery({
    queryKey: [...KEY, 'zaznamy', stav ?? 'vse'],
    queryFn: () => api.get<PagedResult<ImportZaznamDto>>('/importy', {
      params: { stav: stav || undefined, pageSize: 500 }
    }).then(r => r.data),
    // New records keep arriving from ARIA / the CSV folder — refresh while the page is open.
    refetchInterval: 15_000
  })
}

export function useImportDavky() {
  return useQuery({
    queryKey: [...KEY, 'davky'],
    queryFn: () => api.get<PagedResult<ImportDavkaDto>>('/importy/davky', { params: { pageSize: 200 } }).then(r => r.data),
    refetchInterval: 15_000
  })
}

function useImportAction(path: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) =>
      api.post<ImportZpracovaniVysledekDto[]>(`/importy/${path}`, { ids }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      // New patients/series may have been created.
      qc.invalidateQueries({ queryKey: ['pacienti'] })
      qc.invalidateQueries({ queryKey: ['serie'] })
    }
  })
}

export const useZpracovatImport = () => useImportAction('zpracovat')
export const useZamitnoutImport = () => useImportAction('zamitnout')

export function useNacistDavkuZnovu() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.post<ImportDavkaDto>(`/importy/davky/${id}/znovu`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY })
  })
}

/** courseId "C2.1" belongs to serie "C2" — same rule as the backend. */
export const serieFromCourse = (courseId: string) => {
  const dot = courseId.indexOf('.')
  return dot > 0 ? courseId.slice(0, dot) : courseId
}

/** Server timestamps are UTC without a zone marker — show them in local time. */
export function fmtDateTime(value?: string) {
  if (!value) return '–'
  const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z')
  return d.toLocaleString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function fmtDate(value?: string) {
  if (!value) return '–'
  const [y, m, d] = value.split('-')
  return `${d}.${m}.${y}`
}
