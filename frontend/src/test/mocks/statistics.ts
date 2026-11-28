import type { HttpHandler } from 'msw';
import type { PlanStatistics, Statistics } from '../../api/statistics';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

export function mockStatistics(
  overrides: Partial<Statistics> = {}
): Statistics {
  return {
    pristroje: [{ label: 'TrueBeam 1', count: 12 }],
    lokality: [{ label: 'Prostata', count: 7 }],
    fyzici: [{ label: 'Novák Jan', count: 9 }],
    lekari: [{ label: 'Dvořák Karel', count: 5 }],
    ...overrides,
  };
}

export function mockPlanStatistics(
  overrides: Partial<PlanStatistics> = {}
): PlanStatistics {
  return {
    techniky: ['VMAT'],
    rows: [
      {
        jmeno: 'Novák Jan',
        technikyCounts: { VMAT: 3 },
        nevyplneno: 1,
        celkem: 4,
      },
    ],
    ...overrides,
  };
}

export function mockGetStatistics(
  options: MockOptions<Statistics> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/statistics',
    result: mockStatistics(),
    ...options,
  });
}

export function mockGetPlanStatistics(
  options: MockOptions<PlanStatistics> = {}
): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/statistics/plany',
    result: mockPlanStatistics(),
    ...options,
  });
}
