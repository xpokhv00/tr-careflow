import type { HttpHandler } from 'msw';
import type { Pacient, PacientDetail } from '../../api/pacient';
import type { PagedResult } from '../../api/types';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';
import { mockPagedResult } from './paging';

const HTTP_CREATED = 201;

type PacientPathOptions = {
  pacientId?: number;
};

export function mockPacient(overrides: Partial<Pacient> = {}): Pacient {
  return {
    pacientID: 1,
    lastName: 'Svoboda',
    firstName: 'Petr',
    fullName: 'Svoboda Petr',
    vytvorenoKym: 'fyzik1',
    vytvorenoDatumCas: '2026-01-15T10:30:00',
    ...overrides,
  };
}

export function mockPacientDetail(
  overrides: Partial<PacientDetail> = {}
): PacientDetail {
  return {
    ...mockPacient(),
    rodneCislo: '800101/1234',
    serie: [],
    ...overrides,
  };
}

export function mockGetPacienti(
  options: MockOptions<PagedResult<Pacient>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/pacienti',
    result: mockPagedResult([mockPacient()]),
    ...options,
  });
}

export function mockGetPacientDetail({
  pacientId,
  ...options
}: MockOptions<PacientDetail> & PacientPathOptions = {}): HttpHandler {
  const result = options.result ?? mockPacientDetail();
  return mockEndpoint({
    method: 'get',
    path: `/pacienti/${pacientId ?? result.pacientID}`,
    ...options,
    result,
  });
}

export function mockCreatePacient(
  options: MockOptions<Pacient> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/pacienti',
    status: HTTP_CREATED,
    result: mockPacient(),
    ...options,
  });
}
