import type { HttpHandler } from 'msw';
import type {
  ImportDavka,
  ImportStav,
  ImportZaznam,
  ImportZpracovaniVysledek,
} from '../../api/import';
import type { PagedResult } from '../../api/types';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';
import { mockPagedResult } from './paging';

type ImportListOptions = {
  stav?: ImportStav;
};

export function mockImportZaznam(
  overrides: Partial<ImportZaznam> = {}
): ImportZaznam {
  return {
    importZaznamID: 1,
    zdroj: 'ARIA',
    davkaID: 'API-20260115-103000',
    importDavkaID: 1,
    rodneCislo: '800101/1234',
    lastName: 'Svoboda',
    firstName: 'Petr',
    courseId: 'C1.1',
    stav: 'Prijato',
    prijatoDatumCas: '2026-01-15T10:30:00',
    pacientExistuje: false,
    serieExistuje: false,
    kurzExistuje: false,
    ...overrides,
  };
}

export function mockImportDavka(
  overrides: Partial<ImportDavka> = {}
): ImportDavka {
  return {
    importDavkaID: 1,
    zdroj: 'ARIA',
    typ: 'API',
    davkaID: 'API-20260115-103000',
    prijatoDatumCas: '2026-01-15T10:30:00',
    stav: 'Prijato',
    pocetZaznamu: 1,
    pocetNovych: 1,
    pocetAktualizovanych: 0,
    pocetIgnorovanych: 0,
    pocetChyb: 0,
    pocetCekajicich: 1,
    ...overrides,
  };
}

export function mockGetImportZaznamy({
  stav,
  ...options
}: MockOptions<PagedResult<ImportZaznam>> &
  ImportListOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/importy',
    query: stav ? { stav } : {},
    result: mockPagedResult([mockImportZaznam()]),
    ...options,
  });
}

export function mockGetImportDavky(
  options: MockOptions<PagedResult<ImportDavka>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/importy/davky',
    result: mockPagedResult([mockImportDavka()]),
    ...options,
  });
}

export function mockZpracovatImport(
  options: MockOptions<Array<ImportZpracovaniVysledek>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/importy/zpracovat',
    result: [{ importZaznamID: 1, stav: 'Zpracovano' }],
    ...options,
  });
}

export function mockZamitnoutImport(
  options: MockOptions<Array<ImportZpracovaniVysledek>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/importy/zamitnout',
    result: [{ importZaznamID: 1, stav: 'Zamitnuto' }],
    ...options,
  });
}

export function mockNacistDavkuZnovu(
  options: MockOptions<ImportDavka> = {}
): HttpHandler {
  const result = options.result ?? mockImportDavka();
  return mockEndpoint({
    method: 'post',
    path: `/importy/davky/${result.importDavkaID}/znovu`,
    ...options,
    result,
  });
}
