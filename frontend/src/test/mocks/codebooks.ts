import type { HttpHandler } from 'msw';
import type {
  Lokalita,
  Technika,
  Urychlovac,
  Uzivatel,
} from '../../api/codebooks';
import type { UzivatelRole } from '../../api/session';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

type UzivateleOptions = {
  role?: UzivatelRole;
};

export function mockUzivatel(overrides: Partial<Uzivatel> = {}): Uzivatel {
  return {
    uzivatelID: 1,
    externalID: 'fyzik1',
    lastName: 'Novák',
    firstName: 'Jan',
    fullName: 'Novák Jan',
    role: 'Fyzik',
    aktivni: true,
    vytvorenoKym: 'LEGACY',
    vytvorenoDatumCas: '2013-03-15T06:50:00',
    ...overrides,
  };
}

export function mockLokalita(overrides: Partial<Lokalita> = {}): Lokalita {
  return {
    lokalitaID: 1,
    name: 'Prostata',
    aktivni: true,
    ...overrides,
  };
}

export function mockTechnika(overrides: Partial<Technika> = {}): Technika {
  return {
    technikaID: 1,
    name: 'VMAT',
    aktivni: true,
    requiresVerification: false,
    ...overrides,
  };
}

export function mockUrychlovac(
  overrides: Partial<Urychlovac> = {}
): Urychlovac {
  return {
    urychlovacID: 1,
    name: 'TrueBeam 1',
    aktivni: true,
    ...overrides,
  };
}

export function mockGetUzivatele({
  role,
  ...options
}: MockOptions<Array<Uzivatel>> & UzivateleOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/codebooks/uzivatele',
    query: role && { role },
    result: [mockUzivatel()],
    ...options,
  });
}

export function mockGetLokality(
  options: MockOptions<Array<Lokalita>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/codebooks/lokality',
    result: [mockLokalita()],
    ...options,
  });
}

export function mockGetTechniky(
  options: MockOptions<Array<Technika>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/codebooks/techniky',
    result: [mockTechnika()],
    ...options,
  });
}

export function mockGetUrychlovace(
  options: MockOptions<Array<Urychlovac>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/codebooks/urychlovace',
    result: [mockUrychlovac()],
    ...options,
  });
}

export function mockCreateLokalita(
  options: MockOptions<Lokalita> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/codebooks/lokality',
    result: mockLokalita(),
    ...options,
  });
}

export function mockUpdateLokalita(
  options: MockOptions<Lokalita> = {}
): HttpHandler {
  const result = options.result ?? mockLokalita();
  return mockEndpoint({
    method: 'put',
    path: `/codebooks/lokality/${result.lokalitaID}`,
    ...options,
    result,
  });
}

export function mockCreateTechnika(
  options: MockOptions<Technika> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/codebooks/techniky',
    result: mockTechnika(),
    ...options,
  });
}

export function mockUpdateTechnika(
  options: MockOptions<Technika> = {}
): HttpHandler {
  const result = options.result ?? mockTechnika();
  return mockEndpoint({
    method: 'put',
    path: `/codebooks/techniky/${result.technikaID}`,
    ...options,
    result,
  });
}

export function mockCreateUrychlovac(
  options: MockOptions<Urychlovac> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/codebooks/urychlovace',
    result: mockUrychlovac(),
    ...options,
  });
}

export function mockUpdateUrychlovac(
  options: MockOptions<Urychlovac> = {}
): HttpHandler {
  const result = options.result ?? mockUrychlovac();
  return mockEndpoint({
    method: 'put',
    path: `/codebooks/urychlovace/${result.urychlovacID}`,
    ...options,
    result,
  });
}
