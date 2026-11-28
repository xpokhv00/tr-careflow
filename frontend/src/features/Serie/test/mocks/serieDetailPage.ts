import type { HttpHandler } from 'msw';
import type { Kurz } from '../../../../api/kurz';
import type { SerieDetail } from '../../../../api/serie';
import {
  mockGetLokality,
  mockGetTechniky,
  mockGetUrychlovace,
  mockLokalita,
  mockTechnika,
  mockUrychlovac,
} from '../../../../test/mocks/codebooks';
import { mockGetKurzy } from '../../../../test/mocks/kurz';
import {
  mockGetSerieDetail,
  mockSerieDetail,
} from '../../../../test/mocks/serie';

export const KURZ_CODEBOOKS = {
  lokality: [
    mockLokalita({ lokalitaID: 1, name: 'Prostata' }),
    mockLokalita({ lokalitaID: 2, name: 'Prsa' }),
  ],
  techniky: [
    mockTechnika({
      technikaID: 1,
      name: '3D-CRT',
      requiresVerification: false,
    }),
    mockTechnika({ technikaID: 2, name: 'VMAT', requiresVerification: true }),
  ],
  urychlovace: [
    mockUrychlovac({ urychlovacID: 1, name: 'TrueBeam 1' }),
    mockUrychlovac({ urychlovacID: 2, name: 'Halcyon' }),
  ],
};

type SerieDetailPageData = {
  serie?: SerieDetail;
  activeKurzy?: Array<Kurz>;
  archivedKurzy?: Array<Kurz>;
};

export function mockSerieDetailPageRequests({
  serie = mockSerieDetail(),
  activeKurzy = [],
  archivedKurzy = [],
}: SerieDetailPageData = {}): Array<HttpHandler> {
  const serieId = serie.serieID;
  return [
    mockGetSerieDetail({ result: serie }),
    ...mockKurzyEditorRequests({ serieId, activeKurzy, archivedKurzy }),
  ];
}

export function mockKurzyEditorRequests({
  serieId = 1,
  activeKurzy = [],
  archivedKurzy = [],
}: Omit<SerieDetailPageData, 'serie'> & {
  serieId?: number;
} = {}): Array<HttpHandler> {
  return [
    mockGetKurzy({ serieId, archived: false, result: activeKurzy }),
    mockGetKurzy({ serieId, archived: true, result: archivedKurzy }),
    mockGetLokality({ result: KURZ_CODEBOOKS.lokality }),
    mockGetTechniky({ result: KURZ_CODEBOOKS.techniky }),
    mockGetUrychlovace({ result: KURZ_CODEBOOKS.urychlovace }),
  ];
}
