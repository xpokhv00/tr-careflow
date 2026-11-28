import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  QueryClient,
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query';
import { apiClient, getData } from './client';
import { PACIENT_KEYS } from './pacient';
import type { PagedResult, QueryOf, Schemas } from './types';

export const SERIE_KEYS = {
  all: ['serie'],
  list: (params: SerieListParams) => ['serie', 'list', params] as const,
  detail: (serieId: number) => ['serie', 'detail', serieId] as const,
} as const;

export type WorkflowUserStep = Schemas['WorkflowUserStepDto'];

export type Workflow = Schemas['WorkflowDto'];

export type SerieListItem = Schemas['SerieListItemDto'];

export type SerieDetail = Schemas['SerieDetailDto'];

export type SerieListParams = QueryOf<'Serie_GetList'>;

export type CreateSerieRequest = Schemas['CreateSerieCommand'];

export type UpdateSerieRequest = Omit<Schemas['UpdateSerieCommand'], 'serieId'>;

export type UpdateSerieVariables = {
  serieId: number;
  request: UpdateSerieRequest;
};

export type SerieWorkflowStage = Schemas['SerieWorkflowStage'];

export type RecordSerieStageVariables = {
  serieId: number;
  stage: SerieWorkflowStage;
  request: Schemas['WorkflowStageRequest'];
};

export function useSerieList(
  params: SerieListParams
): UseQueryResult<PagedResult<SerieListItem>> {
  return useQuery({
    queryKey: SERIE_KEYS.list(params),
    queryFn: () =>
      apiClient
        .get<PagedResult<SerieListItem>>('/serie', { params })
        .then(getData),
    placeholderData: keepPreviousData,
  });
}

export function useSerieDetail(serieId: number): UseQueryResult<SerieDetail> {
  return useQuery({
    queryKey: SERIE_KEYS.detail(serieId),
    queryFn: () =>
      apiClient.get<SerieDetail>(`/serie/${serieId}`).then(getData),
    enabled: serieId > 0,
  });
}

export function useCreateSerie(): UseMutationResult<
  SerieDetail,
  Error,
  CreateSerieRequest
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateSerieRequest) =>
      apiClient.post<SerieDetail>('/serie', request).then(getData),
    onSuccess: () => invalidateSerieQueries(queryClient),
  });
}

export function useUpdateSerie(): UseMutationResult<
  SerieDetail,
  Error,
  UpdateSerieVariables
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serieId, request }: UpdateSerieVariables) =>
      apiClient.put<SerieDetail>(`/serie/${serieId}`, request).then(getData),
    onSuccess: () => invalidateSerieQueries(queryClient),
  });
}

export function useRecordSerieStage(): UseMutationResult<
  void,
  Error,
  RecordSerieStageVariables
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serieId, stage, request }: RecordSerieStageVariables) =>
      apiClient
        .post<void>(`/serie/${serieId}/workflow/${stage}`, request)
        .then(getData),
    onSuccess: () => invalidateSerieQueries(queryClient),
  });
}

export function useArchiveSerie(): UseMutationResult<void, Error, number> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serieId: number) =>
      apiClient.post<void>(`/serie/${serieId}/archive`).then(getData),
    onSuccess: () => invalidateSerieQueries(queryClient),
  });
}

export function useRestoreSerie(): UseMutationResult<void, Error, number> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serieId: number) =>
      apiClient.post<void>(`/serie/${serieId}/restore`).then(getData),
    onSuccess: () => invalidateSerieQueries(queryClient),
  });
}

function invalidateSerieQueries(
  queryClient: QueryClient
): Promise<Array<void>> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: SERIE_KEYS.all }),
    queryClient.invalidateQueries({ queryKey: PACIENT_KEYS.details }),
  ]);
}
