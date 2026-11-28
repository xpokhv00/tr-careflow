import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { PagedResult, Schemas } from './types';

const PICKER_PAGE_SIZE = 500;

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
    queryFn: () =>
      apiClient.get<PacientDetail>(`/pacienti/${pacientId}`).then(getData),
    enabled: pacientId > 0,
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
