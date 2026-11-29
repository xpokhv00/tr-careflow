import { useQuery } from '@tanstack/react-query'
import api from './client'

export interface ArchivKurzDto {
  kurzID: number
  name: string
  lokalita?: string
  technika?: string
  /** Machine name, e.g. "LU2". */
  urychlovac?: string
  urychlovacID?: number
  naplanovano: boolean
  overeno: boolean
  pocetFrakci?: number
  note?: string
}

export interface ArchivSerieDto {
  serieID: number
  pacientID: number
  rodneCislo: string
  lastName: string
  firstName: string
  serieName: string
  stazeno?: string
  stazenoDatumCas?: string
  /** Doctor who contoured (Access: "Plánující lékař"). */
  lekar?: string
  konturaceDatumCas?: string
  ctSimDatum?: string
  zahajeniDatum?: string
  zakresleniDatum?: string
  planuje?: string
  planovaniDatumCas?: string
  note?: string
  archivovanoDatumCas?: string
  kurzy: ArchivKurzDto[]
}

/** Read-only archive of finished series with their courses. */
export function useArchiv() {
  return useQuery({
    queryKey: ['archiv'],
    queryFn: () => api.get<ArchivSerieDto[]>('/archiv').then(r => r.data)
  })
}
