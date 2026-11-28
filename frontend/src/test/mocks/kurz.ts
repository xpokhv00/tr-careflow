import type { HttpHandler } from 'msw';
import type { Kurz } from '../../api/kurz';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

const HTTP_NO_CONTENT = 204;

type KurzPathOptions = {
  serieId?: number;
  kurzId?: number;
};

type KurzListOptions = {
  serieId?: number;
  archived?: boolean;
};

export function mockKurz(overrides: Partial<Kurz> = {}): Kurz {
  return {
    kurzID: 1,
    serieID: 1,
    name: 'C1.1',
    naplanovano: false,
    overeno: false,
    aktivni: true,
    vytvorenoKym: 'fyzik1',
    vytvorenoDatumCas: '2026-01-15T10:30:00',
    ...overrides,
  };
}

export function mockGetKurzy({
  serieId = 1,
  archived = false,
  ...options
}: MockOptions<Array<Kurz>> & KurzListOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: `/serie/${serieId}/kurzy`,
    query: { archived: String(archived) },
    result: [mockKurz({ serieID: serieId, aktivni: !archived })],
    ...options,
  });
}

export function mockCreateKurz({
  serieId = 1,
  ...options
}: MockOptions<Kurz> & KurzPathOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: `/serie/${serieId}/kurzy`,
    result: mockKurz({ serieID: serieId }),
    ...options,
  });
}

export function mockUpdateKurz({
  serieId = 1,
  ...options
}: MockOptions<Kurz> & KurzPathOptions = {}): HttpHandler {
  const result = options.result ?? mockKurz({ serieID: serieId });
  return mockEndpoint({
    method: 'put',
    path: `/serie/${serieId}/kurzy/${result.kurzID}`,
    ...options,
    result,
  });
}

export function mockArchiveKurz({
  serieId = 1,
  kurzId = 1,
  ...options
}: MockOptions<never> & KurzPathOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'delete',
    path: `/serie/${serieId}/kurzy/${kurzId}`,
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockRestoreKurz({
  serieId = 1,
  kurzId = 1,
  ...options
}: MockOptions<never> & KurzPathOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: `/serie/${serieId}/kurzy/${kurzId}/restore`,
    status: HTTP_NO_CONTENT,
    ...options,
  });
}
