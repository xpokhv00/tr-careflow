import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import { LU_DASHBOARD_KEYS } from './luDashboard';
import type { UzivatelRole } from './session';
import type { Schemas } from './types';

const CODEBOOK_KEYS = {
  uzivatele: (role: UzivatelRole | undefined) =>
    ['codebooks', 'uzivatele', role ?? 'all'] as const,
  allUzivatele: ['codebooks', 'uzivatele', 'active-and-inactive'],
  lokality: ['codebooks', 'lokality'],
  techniky: ['codebooks', 'techniky'],
  urychlovace: ['codebooks', 'urychlovace'],
} as const;

export type Uzivatel = Schemas['UzivatelDto'];

export type Lokalita = Schemas['LokalitaDto'];

export type Technika = Schemas['TechnikaDto'];

export type Urychlovac = Schemas['UrychlovacDto'];

export type SaveLokalitaRequest = Schemas['CreateLokalitaCommand'] & {
  id?: number;
};

export type SaveTechnikaRequest = Schemas['CreateTechnikaCommand'] & {
  id?: number;
};

export type SaveUrychlovacRequest = Schemas['CreateUrychlovacCommand'] & {
  id?: number;
};

export function useUzivatele(
  role?: UzivatelRole
): UseQueryResult<Array<Uzivatel>> {
  return useQuery({
    queryKey: CODEBOOK_KEYS.uzivatele(role),
    queryFn: () =>
      apiClient
        .get<Array<Uzivatel>>('/codebooks/uzivatele', {
          params: { aktivni: true, role },
        })
        .then(getData),
  });
}

export function useAllUzivatele(): UseQueryResult<Array<Uzivatel>> {
  return useQuery({
    queryKey: CODEBOOK_KEYS.allUzivatele,
    queryFn: () =>
      apiClient.get<Array<Uzivatel>>('/codebooks/uzivatele').then(getData),
  });
}

export function useLokality(
  aktivni?: boolean
): UseQueryResult<Array<Lokalita>> {
  return useQuery({
    queryKey: [...CODEBOOK_KEYS.lokality, getAktivniKey(aktivni)],
    queryFn: () =>
      apiClient
        .get<Array<Lokalita>>('/codebooks/lokality', { params: { aktivni } })
        .then(getData),
  });
}

export function useTechniky(
  aktivni?: boolean
): UseQueryResult<Array<Technika>> {
  return useQuery({
    queryKey: [...CODEBOOK_KEYS.techniky, getAktivniKey(aktivni)],
    queryFn: () =>
      apiClient
        .get<Array<Technika>>('/codebooks/techniky', { params: { aktivni } })
        .then(getData),
  });
}

export function useUrychlovace(
  aktivni?: boolean
): UseQueryResult<Array<Urychlovac>> {
  return useQuery({
    queryKey: [...CODEBOOK_KEYS.urychlovace, getAktivniKey(aktivni)],
    queryFn: () => getUrychlovace(aktivni),
    select: selectNamed,
  });
}

export function useAllUrychlovace(): UseQueryResult<Array<Urychlovac>> {
  return useQuery({
    queryKey: [...CODEBOOK_KEYS.urychlovace, getAktivniKey(undefined)],
    queryFn: () => getUrychlovace(undefined),
  });
}

export function useSaveLokalita(): UseMutationResult<
  Lokalita,
  Error,
  SaveLokalitaRequest
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SaveLokalitaRequest) =>
      saveCodebookEntry<Lokalita>('/codebooks/lokality', request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CODEBOOK_KEYS.lokality }),
  });
}

export function useSaveTechnika(): UseMutationResult<
  Technika,
  Error,
  SaveTechnikaRequest
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SaveTechnikaRequest) =>
      saveCodebookEntry<Technika>('/codebooks/techniky', request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CODEBOOK_KEYS.techniky }),
  });
}

export function useSaveUrychlovac(): UseMutationResult<
  Urychlovac,
  Error,
  SaveUrychlovacRequest
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SaveUrychlovacRequest) =>
      saveCodebookEntry<Urychlovac>('/codebooks/urychlovace', request),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CODEBOOK_KEYS.urychlovace }),
        queryClient.invalidateQueries({ queryKey: LU_DASHBOARD_KEYS.all }),
      ]),
  });
}

function getUrychlovace(
  aktivni: boolean | undefined
): Promise<Array<Urychlovac>> {
  return apiClient
    .get<Array<Urychlovac>>('/codebooks/urychlovace', { params: { aktivni } })
    .then(getData);
}

function selectNamed(urychlovace: Array<Urychlovac>): Array<Urychlovac> {
  return urychlovace.filter(({ name }) => name.trim() !== '');
}

function saveCodebookEntry<Entry>(
  path: string,
  request: { id?: number }
): Promise<Entry> {
  const response = request.id
    ? apiClient.put<Entry>(`${path}/${request.id}`, request)
    : apiClient.post<Entry>(path, request);
  return response.then(getData);
}

function getAktivniKey(aktivni: boolean | undefined): string {
  if (aktivni === undefined) {
    return 'all';
  }
  return aktivni ? 'active' : 'inactive';
}
