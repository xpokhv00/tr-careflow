import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { mockEndpoint } from '../test/mockEndpoint';
import { mockPacientLockedBy } from '../test/mocks/pacientEditLock';
import { mockAuthSession } from '../test/mocks/session';
import { server } from '../test/server';
import { apiClient } from './client';
import { pacientEditLockStore } from './pacientEditLockStore';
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

  describe('while an edit lock of a patient is held', () => {
    it.each(['post', 'put', 'delete'] as const)(
      'should send the token of the lock with a %s request',
      async (method) => {
        server.use(echoEditTokenHeader());
        holdEditLock('abc');

        const response = await apiClient.request({ method, url: '/serie/5' });

        expect(response.data).toEqual({ editToken: 'abc' });
      }
    );

    it('should not send the token with a request that only reads', async () => {
      server.use(echoEditTokenHeader());
      holdEditLock('abc');

      const response = await apiClient.get('/serie/5');

      expect(response.data).toEqual({ editToken: null });
    });

    it('should not send the token with the requests for the lock itself', async () => {
      server.use(echoEditTokenHeader());
      holdEditLock('abc');

      const response = await apiClient.put('/pacienti/7/edit-lock/abc');

      expect(response.data).toEqual({ editToken: null });
    });

    it('should not send the token of a lock that the API has not granted yet', async () => {
      server.use(echoEditTokenHeader());
      pacientEditLockStore.reserve({ patientId: 7, token: 'abc' }, vi.fn());

      const response = await apiClient.post('/serie/5');

      expect(response.data).toEqual({ editToken: null });
    });

    describe('when the API refuses a change with 423', () => {
      it('should tell the owner of the lock who is editing the patient and reject the request', async () => {
        server.use(
          mockEndpoint({
            method: 'post',
            path: '/serie/5/archive',
            ...mockPacientLockedBy('Novák Jan'),
          })
        );
        const onLost = holdEditLock('abc');

        await expect(apiClient.post('/serie/5/archive')).rejects.toThrow(
          'Request failed with status code 423'
        );

        expect(onLost).toHaveBeenCalledWith('Novák Jan');
      });

      it('should tell the owner that the lock expired when nobody else holds it', async () => {
        server.use(
          mockEndpoint({
            method: 'post',
            path: '/serie/5/archive',
            status: 423,
            errorBody: {
              error: 'Platnost zámku vypršela. Otevřete úpravy znovu.',
            },
          })
        );
        const onLost = holdEditLock('abc');

        await expect(apiClient.post('/serie/5/archive')).rejects.toThrow(
          'Request failed with status code 423'
        );

        expect(onLost).toHaveBeenCalledWith(undefined);
      });

      it('should leave the lock alone when the refused request did not carry its token', async () => {
        server.use(
          mockEndpoint({
            method: 'put',
            path: '/pacienti/7/edit-lock/abc',
            ...mockPacientLockedBy('Novák Jan'),
          })
        );
        const onLost = holdEditLock('abc');

        await expect(
          apiClient.put('/pacienti/7/edit-lock/abc')
        ).rejects.toThrow('Request failed with status code 423');

        expect(onLost).not.toHaveBeenCalled();
      });
    });

    describe('when the API responds with 401', () => {
      it('should forget the lock together with the session', async () => {
        server.use(
          mockEndpoint({ method: 'get', path: '/serie', status: 401 })
        );
        holdEditLock('abc');

        await expect(apiClient.get('/serie')).rejects.toThrow(
          'Request failed with status code 401'
        );

        expect(pacientEditLockStore.get()).toBeUndefined();
      });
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

function holdEditLock(token: string): () => void {
  const onLost = vi.fn();
  const lock = { patientId: 7, token };
  pacientEditLockStore.reserve(lock, onLost);
  pacientEditLockStore.confirm(lock);
  return onLost;
}

function echoEditTokenHeader(): ReturnType<typeof http.all> {
  return http.all('*/api/v1/*', ({ request }) =>
    HttpResponse.json({
      editToken: request.headers.get('x-patient-edit-token'),
    })
  );
}

function echoAuthorizationHeader(): ReturnType<typeof http.get> {
  return http.get('*/api/v1/serie', ({ request }) =>
    HttpResponse.json({ authorization: request.headers.get('authorization') })
  );
}
