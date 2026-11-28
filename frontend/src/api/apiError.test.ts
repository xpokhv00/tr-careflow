import { describe, expect, it } from 'vitest';
import { mockEndpoint } from '../test/mockEndpoint';
import { server } from '../test/server';
import { getApiErrorLockHolder, getApiErrorMessages } from './apiError';
import { apiClient } from './client';

describe('getApiErrorMessages', () => {
  it('should return every message of a validation error', async () => {
    server.use(
      mockEndpoint({
        method: 'post',
        path: '/serie',
        status: 400,
        errorBody: {
          type: 'ValidationError',
          errors: {
            Name: ['Název je povinný'],
            PacientId: ['Pacient neexistuje', 'Pacient je archivován'],
          },
        },
      })
    );

    const error: unknown = await apiClient.post('/serie').catch((e) => e);

    expect(getApiErrorMessages(error)).toEqual([
      'Název je povinný',
      'Pacient neexistuje',
      'Pacient je archivován',
    ]);
  });

  it('should return the message of a plain error response', async () => {
    server.use(
      mockEndpoint({
        method: 'get',
        path: '/serie/99',
        status: 404,
        errorBody: { error: 'Série 99 nenalezena' },
      })
    );

    const error: unknown = await apiClient.get('/serie/99').catch((e) => e);

    expect(getApiErrorMessages(error)).toEqual(['Série 99 nenalezena']);
  });

  it('should return no messages for a response without a known body', async () => {
    server.use(mockEndpoint({ method: 'get', path: '/serie', status: 500 }));

    const error: unknown = await apiClient.get('/serie').catch((e) => e);

    expect(getApiErrorMessages(error)).toEqual([]);
  });

  it('should return no messages for an error that did not come from the API', () => {
    expect(getApiErrorMessages(new Error('Unexpected'))).toEqual([]);
  });
});

describe('getApiErrorLockHolder', () => {
  it('should return who holds the edit lock of the patient', async () => {
    server.use(
      mockEndpoint({
        method: 'post',
        path: '/serie/5/archive',
        status: 423,
        errorBody: {
          error: 'Pacienta právě upravuje Novák Jan.',
          holder: 'Novák Jan',
        },
      })
    );

    const error: unknown = await apiClient
      .post('/serie/5/archive')
      .catch((e) => e);

    expect(getApiErrorLockHolder(error)).toBe('Novák Jan');
  });

  it('should return nothing for a response that names no holder', async () => {
    server.use(
      mockEndpoint({
        method: 'post',
        path: '/serie/5/archive',
        status: 423,
        errorBody: { error: 'Platnost zámku vypršela. Otevřete úpravy znovu.' },
      })
    );

    const error: unknown = await apiClient
      .post('/serie/5/archive')
      .catch((e) => e);

    expect(getApiErrorLockHolder(error)).toBeUndefined();
  });

  it('should return nothing for a response without a body', async () => {
    server.use(mockEndpoint({ method: 'get', path: '/serie', status: 500 }));

    const error: unknown = await apiClient.get('/serie').catch((e) => e);

    expect(getApiErrorLockHolder(error)).toBeUndefined();
  });

  it('should return nothing for an error that did not come from the API', () => {
    expect(getApiErrorLockHolder(new Error('Unexpected'))).toBeUndefined();
  });
});
