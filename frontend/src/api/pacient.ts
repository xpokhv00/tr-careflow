import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { PagedResult, Schemas } from './types';

const PICKER_PAGE_SIZE = 500;
const ALWAYS_STALE_MS = 0;

export const PACIENT_KEYS = {
  all: ['pacienti'],
  picker: ['pacienti', 'picker'],
  details: ['pacienti', 'detail'],
  detail: (pacientId: number) => ['pacienti', 'detail', pacientId] as const,
} as const;

export type Pacient = Schemas['PacientDto'];

export type PacientDetail = Schemas['PacientDetailDto'];

export type CreatePacientRequest = Schemas['CreatePacientCommand'];

export function usePacientPickerList(): UseQueryResult<Array<Pacient>> {
  return useQuery({
    queryKey: PACIENT_KEYS.picker,
    queryFn: () =>
      apiClient
        .get<PagedResult<Pacient>>('/pacienti', {
          params: { pageSize: PICKER_PAGE_SIZE },
        })
        .then((response) => response.data.items),
  });
}

export function usePacientDetail(
  pacientId: number
): UseQueryResult<PacientDetail> {
  return useQuery({
    queryKey: PACIENT_KEYS.detail(pacientId),
    queryFn: () => getPacientDetail(pacientId),
    enabled: pacientId > 0,
  });
}

export function useFetchPacientDetail(): (
  pacientId: number
) => Promise<PacientDetail> {
  const queryClient = useQueryClient();
  return (pacientId) =>
    queryClient.fetchQuery({
      queryKey: PACIENT_KEYS.detail(pacientId),
      queryFn: () => getPacientDetail(pacientId),
      staleTime: ALWAYS_STALE_MS,
    });
}

export function useCreatePacient(): UseMutationResult<
  Pacient,
  Error,
  CreatePacientRequest
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreatePacientRequest) =>
      apiClient.post<Pacient>('/pacienti', request).then(getData),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: PACIENT_KEYS.all }),
  });
}

function getPacientDetail(pacientId: number): Promise<PacientDetail> {
  return apiClient.get<PacientDetail>(`/pacienti/${pacientId}`).then(getData);
}
