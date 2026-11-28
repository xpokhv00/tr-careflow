import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import { PACIENT_KEYS } from './pacient';
import { SERIE_KEYS } from './serie';
import type { PagedResult, Schemas } from './types';

const ZAZNAMY_PAGE_SIZE = 500;
const DAVKY_PAGE_SIZE = 200;
const REFETCH_INTERVAL_MS = 15_000;

const IMPORT_KEYS = {
  all: ['importy'],
  zaznamy: (stav: ImportStav | undefined) =>
    ['importy', 'zaznamy', stav ?? 'all'] as const,
  davky: ['importy', 'davky'],
} as const;

export type ImportStav = Schemas['ImportStav'];

export type ImportDavkaStav = Schemas['ImportDavkaStav'];

export type ImportDavkaTyp = Schemas['ImportDavkaTyp'];

export type ImportZaznam = Schemas['ImportZaznamDto'];

export type ImportDavka = Schemas['ImportDavkaDto'];

export type ImportZpracovaniVysledek = Schemas['ImportZpracovaniVysledekDto'];

type ImportAction = 'zpracovat' | 'zamitnout';

export function useImportList(
  stav?: ImportStav
): UseQueryResult<PagedResult<ImportZaznam>> {
  return useQuery({
    queryKey: IMPORT_KEYS.zaznamy(stav),
    queryFn: () =>
      apiClient
        .get<PagedResult<ImportZaznam>>('/importy', {
          params: { stav, pageSize: ZAZNAMY_PAGE_SIZE },
        })
        .then(getData),
    refetchInterval: REFETCH_INTERVAL_MS,
  });
}

export function useImportDavky(): UseQueryResult<PagedResult<ImportDavka>> {
  return useQuery({
    queryKey: IMPORT_KEYS.davky,
    queryFn: () =>
      apiClient
        .get<PagedResult<ImportDavka>>('/importy/davky', {
          params: { pageSize: DAVKY_PAGE_SIZE },
        })
        .then(getData),
    refetchInterval: REFETCH_INTERVAL_MS,
  });
}

export function useRefreshImports(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: IMPORT_KEYS.all });
}

export function useZpracovatImport(): UseMutationResult<
  Array<ImportZpracovaniVysledek>,
  Error,
  Array<number>
> {
  return useImportAction('zpracovat');
}

export function useZamitnoutImport(): UseMutationResult<
  Array<ImportZpracovaniVysledek>,
  Error,
  Array<number>
> {
  return useImportAction('zamitnout');
}

export function useNacistDavkuZnovu(): UseMutationResult<
  ImportDavka,
  Error,
  number
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (importDavkaId: number) =>
      apiClient
        .post<ImportDavka>(`/importy/davky/${importDavkaId}/znovu`)
        .then(getData),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: IMPORT_KEYS.all }),
  });
}

function useImportAction(
  action: ImportAction
): UseMutationResult<Array<ImportZpracovaniVysledek>, Error, Array<number>> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: Array<number>) =>
      apiClient
        .post<Array<ImportZpracovaniVysledek>>(`/importy/${action}`, { ids })
        .then(getData),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: IMPORT_KEYS.all }),
        queryClient.invalidateQueries({ queryKey: PACIENT_KEYS.all }),
        queryClient.invalidateQueries({ queryKey: SERIE_KEYS.all }),
      ]),
  });
}
