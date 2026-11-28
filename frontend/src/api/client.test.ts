import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { mockEndpoint } from '../test/mockEndpoint';
import { mockAuthSession } from '../test/mocks/session';
import { server } from '../test/server';
import { apiClient } from './client';
import { sessionStore } from './session';

describe('apiClient', () => {
  it('should send the session token as a bearer token', async () => {
    server.use(echoAuthorizationHeader());
    sessionStore.set(mockAuthSession({ token: 'abc' }));

    const response = await apiClient.get('/serie');

    expect(response.data).toEqual({ authorization: 'Bearer abc' });
  });

  it('should send no authorization header without a session', async () => {
    server.use(echoAuthorizationHeader());

    const response = await apiClient.get('/serie');

    expect(response.data).toEqual({ authorization: null });
  });

  describe('when the API responds with 401', () => {
    it('should clear the session and reject the request', async () => {
      server.use(mockEndpoint({ method: 'get', path: '/serie', status: 401 }));
      sessionStore.set(mockAuthSession());

      await expect(apiClient.get('/serie')).rejects.toThrow(
        'Request failed with status code 401'
      );

      expect(sessionStore.get()).toBeUndefined();
    });
  });

  describe('when the API responds with another error', () => {
    it('should keep the session and reject the request', async () => {
      server.use(mockEndpoint({ method: 'get', path: '/serie', status: 500 }));
      sessionStore.set(mockAuthSession({ token: 'abc' }));

      await expect(apiClient.get('/serie')).rejects.toThrow(
        'Request failed with status code 500'
      );

      expect(sessionStore.get()?.token).toBe('abc');
    });
  });
});

function echoAuthorizationHeader(): ReturnType<typeof http.get> {
  return http.get('*/api/v1/serie', ({ request }) =>
    HttpResponse.json({ authorization: request.headers.get('authorization') })
  );
}
