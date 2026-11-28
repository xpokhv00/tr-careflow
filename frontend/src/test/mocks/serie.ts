import type { HttpHandler } from 'msw';
import type {
  SerieDetail,
  SerieListItem,
  SerieWorkflowStage,
  Workflow,
} from '../../api/serie';
import type { PagedResult } from '../../api/types';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';
import { mockPagedResult } from './paging';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

type SeriePathOptions = {
  serieId?: number;
};

type SerieStagePathOptions = SeriePathOptions & {
  stage: SerieWorkflowStage;
};

export function mockWorkflow(overrides: Partial<Workflow> = {}): Workflow {
  return {
    step1CtSim: { done: false },
    step2Stazeni: { done: false },
    step3Konturace: { done: false },
    step4Zakresleni: { done: false },
    step5Planovani: { done: false },
    stepZahajeni: { done: false },
    completedSteps: 0,
    totalSteps: 4,
    zakresleniChybi: false,
    planovatChybi: false,
    supportsStageActions: true,
    ...overrides,
  };
}

export function mockSerieListItem(
  overrides: Partial<SerieListItem> = {}
): SerieListItem {
  return {
    serieID: 1,
    pacientID: 1,
    rodneCislo: '800101/1234',
    pacientFullName: 'Svoboda Petr',
    name: 'C1',
    archivovano: false,
    odstraneno: false,
    workflow: mockWorkflow(),
    vytvorenoKym: 'fyzik1',
    vytvorenoDatumCas: '2026-01-15T10:30:00',
    ...overrides,
  };
}

export function mockSerieDetail(
  overrides: Partial<SerieDetail> = {}
): SerieDetail {
  return {
    ...mockSerieListItem(),
    kurzy: [],
    ...overrides,
  };
}

export function mockGetSerieList(
  options: MockOptions<PagedResult<SerieListItem>> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/serie',
    result: mockPagedResult([mockSerieListItem()]),
    ...options,
  });
}

export function mockGetSerieDetail({
  serieId,
  ...options
}: MockOptions<SerieDetail> & SeriePathOptions = {}): HttpHandler {
  const result = options.result ?? mockSerieDetail();
  return mockEndpoint({
    method: 'get',
    path: `/serie/${serieId ?? result.serieID}`,
    ...options,
    result,
  });
}

export function mockCreateSerie(
  options: MockOptions<SerieDetail> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: '/serie',
    status: HTTP_CREATED,
    result: mockSerieDetail(),
    ...options,
  });
}

export function mockUpdateSerie({
  serieId,
  ...options
}: MockOptions<SerieDetail> & SeriePathOptions = {}): HttpHandler {
  const result = options.result ?? mockSerieDetail();
  return mockEndpoint({
    method: 'put',
    path: `/serie/${serieId ?? result.serieID}`,
    ...options,
    result,
  });
}

export function mockRecordSerieStage({
  serieId = 1,
  stage,
  ...options
}: MockOptions<never> & SerieStagePathOptions): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: `/serie/${serieId}/workflow/${stage}`,
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockArchiveSerie({
  serieId = 1,
  ...options
}: MockOptions<never> & SeriePathOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: `/serie/${serieId}/archive`,
    status: HTTP_NO_CONTENT,
    ...options,
  });
}

export function mockRestoreSerie({
  serieId = 1,
  ...options
}: MockOptions<never> & SeriePathOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'post',
    path: `/serie/${serieId}/restore`,
    status: HTTP_NO_CONTENT,
    ...options,
  });
}
