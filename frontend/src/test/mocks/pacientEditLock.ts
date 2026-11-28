import type { HttpHandler } from 'msw';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

const HTTP_NO_CONTENT = 204;
const HTTP_LOCKED = 423;

type EditLockPathOptions = {
  pacientId?: number;
};

type EditLockOptions = MockOptions<never> & EditLockPathOptions;

export function mockAcquirePacientEditLock({
  pacientId = 1,
  ...options
}: EditLockOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'put',
    path: getEditLockPath(pacientId),
    query: { acquire: 'true' },
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockRenewPacientEditLock({
  pacientId = 1,
  ...options
}: EditLockOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'put',
    path: getEditLockPath(pacientId),
    query: { acquire: 'false' },
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockReleasePacientEditLock({
  pacientId = 1,
  ...options
}: EditLockOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'delete',
    path: getEditLockPath(pacientId),
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockPacientEditLockRequests(
  options: EditLockPathOptions = {}
): Array<HttpHandler> {
  return [
    mockAcquirePacientEditLock(options),
    mockReleasePacientEditLock(options),
  ];
}

export function mockPacientLockedBy(holder: string): MockOptions<never> {
  return {
    status: HTTP_LOCKED,
    errorBody: { error: `Pacienta právě upravuje ${holder}.`, holder },
  };
}

function getEditLockPath(pacientId: number): string {
  return `/pacienti/${pacientId}/edit-lock/:token`;
}
