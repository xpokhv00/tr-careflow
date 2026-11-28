import { useQuery } from '@tanstack/react-query'
import api from './client'

export interface PristrojDenDto {
  datum: string
  /** Expected patients: max(booked, usual average) + RT-CareFlow courses starting by then. */
  pacientu: number
  /** Already booked in ARIA (patients in treatment). */
  rezervovano: number
  /** true = expected value comes from the average (bookings are lower). */
  odhad: boolean
}

export interface PristrojVytizeniDto {
  urychlovacID?: number
  nazev: string
  machineId: string
  vhodny: boolean
  doporuceno: boolean
  duvod: string
  /** Earliest working day from which there is a free place on every day of the whole course. */
  nejblizsiStart?: string
  /** Working days of waiting from the requested date. */
  cekaniPracDni?: number
  /** Fewest free places on any day of the course (starting at nejblizsiStart). */
  volnaMistaMin?: number
  /** Average load during that course, % of capacity. */
  vytizeniProcent?: number
  kapacita?: number
  historickyPrumer?: number
  schopnosti: string[]
  skladbaPacientu: Record<string, number>
  planovaneStarty: number
  dny: PristrojDenDto[]
}

export interface PristrojeDoporuceniDto {
  od: string
  /** Course length (daily fractions) used for the search. */
  pocetFrakci: number
  pocetFrakciZdroj: string
  pozadavky: string[]
  upozorneni?: string
  dataDo?: string
  pristroje: PristrojVytizeniDto[]
}

export function usePristrojeDoporuceni(
  params: { od?: string; serieId?: number; technikaId?: number; frakci?: number },
  enabled = true
) {
  return useQuery({
    queryKey: ['pristroje-doporuceni', params],
    queryFn: () => api.get<PristrojeDoporuceniDto>('/pristroje/doporuceni', { params }).then(r => r.data),
    enabled
  })
}
