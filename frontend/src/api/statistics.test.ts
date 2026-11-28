import { waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetPlanStatistics,
  mockGetStatistics,
  mockPlanStatistics,
  mockStatistics,
} from '../test/mocks/statistics';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { usePlanStatistics, useStatistics } from './statistics';

describe('statistics', () => {
  describe('useStatistics', () => {
    it('should request the statistics for the given start-date range', async () => {
      const onRequest = vi.fn();
      const statistics = mockStatistics({
        pristroje: [{ label: 'Halcyon', count: 3 }],
      });

      const { result } = renderHookWithProviders(
        () =>
          useStatistics({ zahajeniOd: '2026-01-01', zahajeniDo: '2026-01-31' }),
        { mocks: [mockGetStatistics({ result: statistics, onRequest })] }
      );

      await waitFor(() => expect(result.current.data).toEqual(statistics));
      expect(onRequest).toHaveBeenCalledWith({
        query: { zahajeniOd: '2026-01-01', zahajeniDo: '2026-01-31' },
        body: undefined,
      });
    });
  });

  describe('usePlanStatistics', () => {
    it('should request plan statistics of physicists by default', async () => {
      const onRequest = vi.fn();
      const statistics = mockPlanStatistics({ techniky: ['IMRT'] });

      const { result } = renderHookWithProviders(() => usePlanStatistics({}), {
        mocks: [mockGetPlanStatistics({ result: statistics, onRequest })],
      });

      await waitFor(() => expect(result.current.data).toEqual(statistics));
      expect(onRequest).toHaveBeenCalledWith({
        query: { typ: 'Fyzici' },
        body: undefined,
      });
    });

    it('should request plan statistics for the given type and range', async () => {
      const onRequest = vi.fn();

      const { result } = renderHookWithProviders(
        () =>
          usePlanStatistics({
            od: '2026-01-01',
            doDate: '2026-01-31',
            typ: 'Lekari',
          }),
        { mocks: [mockGetPlanStatistics({ onRequest })] }
      );

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(onRequest).toHaveBeenCalledWith({
        query: { od: '2026-01-01', doDate: '2026-01-31', typ: 'Lekari' },
        body: undefined,
      });
    });
  });
});
