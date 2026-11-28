import type { HttpHandler } from 'msw';
import type { SerieListItem } from '../../../../api/serie';
import type { PagedResult } from '../../../../api/types';
import {
  mockGetUzivatele,
  mockUzivatel,
} from '../../../../test/mocks/codebooks';
import { mockGetSerieList } from '../../../../test/mocks/serie';

export const PACIENT_LIST_USERS = {
  fyzici: [
    mockUzivatel({ uzivatelID: 3, fullName: 'Novák Jan', role: 'Fyzik' }),
    mockUzivatel({ uzivatelID: 4, fullName: 'Malá Jana', role: 'Fyzik' }),
  ],
  lekari: [
    mockUzivatel({ uzivatelID: 7, fullName: 'Dvořák Karel', role: 'Lekar' }),
  ],
};

export function mockPacientListUserRequests(): Array<HttpHandler> {
  return [
    mockGetUzivatele({ role: 'Fyzik', result: PACIENT_LIST_USERS.fyzici }),
    mockGetUzivatele({ role: 'Lekar', result: PACIENT_LIST_USERS.lekari }),
  ];
}

export function mockPacientListRequests(
  result?: PagedResult<SerieListItem>
): Array<HttpHandler> {
  return [
    mockGetSerieList(result ? { result } : {}),
    ...mockPacientListUserRequests(),
  ];
}
