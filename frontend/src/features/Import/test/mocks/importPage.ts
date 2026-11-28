import type { HttpHandler } from 'msw';
import type { ImportDavka, ImportZaznam } from '../../../../api/import';
import {
  mockGetImportDavky,
  mockGetImportZaznamy,
  mockImportDavka,
  mockImportZaznam,
} from '../../../../test/mocks/import';
import { mockPagedResult } from '../../../../test/mocks/paging';

type ImportPageData = {
  pending?: Array<ImportZaznam>;
  history?: Array<ImportZaznam>;
  davky?: Array<ImportDavka>;
};

export function mockImportPageRequests({
  pending = [mockImportZaznam()],
  history = pending,
  davky = [mockImportDavka()],
}: ImportPageData = {}): Array<HttpHandler> {
  return [
    mockGetImportZaznamy({
      stav: 'Prijato',
      result: mockPagedResult(pending),
    }),
    mockGetImportZaznamy({ result: mockPagedResult(history) }),
    mockGetImportDavky({ result: mockPagedResult(davky) }),
  ];
}

export function mockImportZaznamy(count: number): Array<ImportZaznam> {
  return Array.from({ length: count }, (_zaznam, index) =>
    mockImportZaznam({
      importZaznamID: index + 1,
      lastName: `Pacient${String(index + 1).padStart(2, '0')}`,
      firstName: 'Jan',
      stav: 'Zpracovano',
    })
  );
}
