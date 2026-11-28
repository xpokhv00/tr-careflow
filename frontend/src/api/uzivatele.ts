import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from './client'
import type { UzivatelDto, UzivatelRole } from './types'

/** Body of create/update — the login identifier is ExternalID. */
export interface UzivatelForm {
  lastName: string
  firstName: string
  role: UzivatelRole
  externalID?: string
  email?: string
  aktivni: boolean
}

const KEY = ['sprava-uzivatelu']

/** All accounts including inactive ones and administrators (admin only). */
export function useSpravaUzivatelu() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<UzivatelDto[]>('/uzivatele').then(r => r.data)
  })
}

export function useUlozitUzivatele() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, form }: { id?: number; form: UzivatelForm }) =>
      id === undefined
        ? api.post<UzivatelDto>('/uzivatele', form).then(r => r.data)
        : api.put<UzivatelDto>(`/uzivatele/${id}`, { ...form, uzivatelId: id }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
      // Doctor / physicist pickers elsewhere in the app.
      qc.invalidateQueries({ queryKey: ['uzivatele'] })
    }
  })
}

/** First validation message from the API's error response, if any. */
export function chybaZOdpovedi(error: unknown): string | undefined {
  const data = (error as any)?.response?.data
  const errors = data?.errors as Record<string, string[]> | undefined
  return errors ? Object.values(errors).flat()[0] : data?.error
}
