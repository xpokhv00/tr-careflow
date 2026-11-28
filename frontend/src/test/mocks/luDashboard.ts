import type { HttpHandler } from 'msw';
import type {
  LuDashboard,
  LuDashboardDay,
  LuDashboardKpis,
  LuDashboardMachine,
} from '../../api/luDashboard';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

type LuDashboardOptions = {
  date?: string;
};

export function mockLuDashboardKpis(
  overrides: Partial<LuDashboardKpis> = {}
): LuDashboardKpis {
  return {
    treatmentPatients: 30,
    newSetups: 2,
    pediatricPatients: 1,
    stereotacticPatients: 3,
    interruptedPatients: 4,
    ...overrides,
  };
}

export function mockLuDashboardDay(
  overrides: Partial<LuDashboardDay> = {}
): LuDashboardDay {
  return {
    date: '2026-11-10',
    patientCount: 30,
    firstScheduledTime: '07:00',
    lastScheduledTime: '16:10',
    ...overrides,
  };
}

export function mockLuDashboardMachine(
  overrides: Partial<LuDashboardMachine> = {}
): LuDashboardMachine {
  return {
    machineId: 'LU1',
    completedPatients: 18,
    remainingPatients: 12,
    days: [
      { date: '2026-11-08', patientCount: 0 },
      mockLuDashboardDay({
        date: '2026-11-09',
        patientCount: 28,
        lastScheduledTime: '15:30',
      }),
      mockLuDashboardDay(),
      mockLuDashboardDay({
        date: '2026-11-11',
        patientCount: 27,
        firstScheduledTime: '07:10',
        lastScheduledTime: '15:50',
      }),
      mockLuDashboardDay({
        date: '2026-11-12',
        patientCount: 29,
        lastScheduledTime: '15:40',
      }),
    ],
    ...overrides,
  };
}

export function mockLuDashboard(
  overrides: Partial<LuDashboard> = {}
): LuDashboard {
  return {
    date: '2026-11-10',
    dates: [
      '2026-11-08',
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
    ],
    kpis: mockLuDashboardKpis(),
    machines: [mockLuDashboardMachine()],
    ...overrides,
  };
}

export function mockGetLuDashboard({
  date,
  ...options
}: MockOptions<LuDashboard> & LuDashboardOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: '/lu-dashboard',
    query: date === undefined ? {} : { date },
    result: mockLuDashboard(),
    ...options,
  });
}
