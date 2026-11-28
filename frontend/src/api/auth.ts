import { useMutation, useQuery } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { AuthSession, AuthUser } from './session';
import type { Schemas } from './types';

const DEV_USERS_KEY = ['auth', 'dev-users'] as const;

export type DevUser = AuthUser;

type DevTokenResponse = Schemas['DevTokenResponse'];

export function useDevUsers(): UseQueryResult<Array<DevUser>> {
  return useQuery({
    queryKey: DEV_USERS_KEY,
    queryFn: () =>
      apiClient.get<Array<DevUser>>('/auth/dev-users').then(getData),
  });
}

export function useDevLogin(): UseMutationResult<AuthSession, Error, number> {
  return useMutation({
    mutationFn: (uzivatelId: number) =>
      apiClient
        .post<DevTokenResponse>('/auth/dev-token', { uzivatelId })
        .then(getData)
        .then(({ token, user }) => ({ token, user })),
  });
}
