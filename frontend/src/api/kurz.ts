import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  QueryClient,
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query';
import { apiClient, getData } from './client';
import { SERIE_KEYS } from './serie';
import type { Schemas } from './types';

const KURZ_KEYS = {
  bySerie: (serieId: number) => ['kurzy', serieId] as const,
  list: (serieId: number, archived: boolean) =>
    ['kurzy', serieId, archived ? 'archived' : 'active'] as const,
} as const;

export type Kurz = Schemas['KurzDto'];

export type CreateKurzRequest = Schemas['CreateKurzCommand'];

export type UpdateKurzRequest = Schemas['UpdateKurzCommand'];

type OptimisticUpdate = {
  previousKurzy: Array<Kurz> | undefined;
};

export function useKurzList(
  serieId: number,
  archived: boolean
): UseQueryResult<Array<Kurz>> {
  return useQuery({
    queryKey: KURZ_KEYS.list(serieId, archived),
    queryFn: () =>
      apiClient
        .get<Array<Kurz>>(`/serie/${serieId}/kurzy`, { params: { archived } })
        .then(getData),
    enabled: serieId > 0,
  });
}

export function useCreateKurz(
  serieId: number
): UseMutationResult<Kurz, Error, CreateKurzRequest> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateKurzRequest) =>
      apiClient.post<Kurz>(`/serie/${serieId}/kurzy`, request).then(getData),
    onSuccess: () => invalidateKurzQueries(queryClient, serieId),
  });
}

export function useUpdateKurz(
  serieId: number
): UseMutationResult<Kurz, Error, UpdateKurzRequest, OptimisticUpdate> {
  const queryClient = useQueryClient();
  const activeKurzyKey = KURZ_KEYS.list(serieId, false);
  return useMutation({
    mutationFn: (request: UpdateKurzRequest) =>
      apiClient
        .put<Kurz>(`/serie/${serieId}/kurzy/${request.kurzId}`, request)
        .then(getData),
    onMutate: async (request) => {
      await queryClient.cancelQueries({ queryKey: activeKurzyKey });
      const previousKurzy =
        queryClient.getQueryData<Array<Kurz>>(activeKurzyKey);
      queryClient.setQueryData<Array<Kurz>>(activeKurzyKey, (kurzy) =>
        kurzy?.map((kurz) =>
          kurz.kurzID === request.kurzId ? applyUpdate(kurz, request) : kurz
        )
      );
      return { previousKurzy };
    },
    onError: (_error, _request, optimisticUpdate) => {
      queryClient.setQueryData(activeKurzyKey, optimisticUpdate?.previousKurzy);
    },
    onSettled: () => invalidateKurzQueries(queryClient, serieId),
  });
}

export function useArchiveKurz(
  serieId: number
): UseMutationResult<void, Error, number> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (kurzId: number) =>
      apiClient.delete<void>(`/serie/${serieId}/kurzy/${kurzId}`).then(getData),
    onSuccess: () => invalidateKurzQueries(queryClient, serieId),
  });
}

export function useRestoreKurz(
  serieId: number
): UseMutationResult<void, Error, number> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (kurzId: number) =>
      apiClient
        .post<void>(`/serie/${serieId}/kurzy/${kurzId}/restore`)
        .then(getData),
    onSuccess: () => invalidateKurzQueries(queryClient, serieId),
  });
}

function invalidateKurzQueries(
  queryClient: QueryClient,
  serieId: number
): Promise<Array<void>> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: KURZ_KEYS.bySerie(serieId) }),
    queryClient.invalidateQueries({ queryKey: SERIE_KEYS.detail(serieId) }),
  ]);
}

function applyUpdate(kurz: Kurz, request: UpdateKurzRequest): Kurz {
  return {
    ...kurz,
    name: request.name,
    lokalitaID: request.lokalitaId ?? undefined,
    technikaID: request.technikaId ?? undefined,
    urychlovacID: request.urychlovacId ?? undefined,
    naplanovano: request.naplanovano,
    overeno: request.overeno,
    note: request.note ?? undefined,
  };
}
