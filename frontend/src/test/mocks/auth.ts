import type { HttpHandler } from 'msw';
import type { DevUser } from '../../api/auth';
import type { AuthSession } from '../../api/session';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';
import { mockAuthSession, mockAuthUser } from './session';

export function mockGetDevUsers(
  options: MockOptions<Array<DevUser>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/auth/dev-users',
    result: [mockAuthUser()],
    ...options,
  });
}

export function mockDevLogin(
  options: MockOptions<AuthSession> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/auth/dev-token',
    result: mockAuthSession(),
    ...options,
  });
}
