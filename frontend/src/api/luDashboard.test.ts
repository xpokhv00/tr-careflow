import { waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetLuDashboard,
  mockLuDashboard,
  mockLuDashboardKpis,
} from '../test/mocks/luDashboard';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { useLuDashboard } from './luDashboard';

describe('luDashboard', () => {
  describe('useLuDashboard', () => {
    it('should request the dashboard of the given day', async () => {
      const onRequest = vi.fn();
      const dashboard = mockLuDashboard({
        kpis: mockLuDashboardKpis({ treatmentPatients: 112 }),
      });

      const { result } = renderHookWithProviders(
        () => useLuDashboard({ date: '2026-11-10' }),
        { mocks: [mockGetLuDashboard({ result: dashboard, onRequest })] }
      );

      await waitFor(() => expect(result.current.data).toEqual(dashboard));
      expect(onRequest).toHaveBeenCalledWith({
        query: { date: '2026-11-10' },
        body: undefined,
      });
    });

    it('should request another day when the day changes', async () => {
      const onRequest = vi.fn();
      const nextDay = mockLuDashboard({ date: '2026-11-11' });

      const { result, rerender } = renderHookWithProviders(
        (date: string) => useLuDashboard({ date }),
        {
          initialProps: '2026-11-10',
          mocks: [
            mockGetLuDashboard({ date: '2026-11-10' }),
            mockGetLuDashboard({
              date: '2026-11-11',
              result: nextDay,
              onRequest,
            }),
          ],
        }
      );
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      rerender('2026-11-11');

      await waitFor(() => expect(result.current.data).toEqual(nextDay));
      expect(onRequest).toHaveBeenCalledWith({
        query: { date: '2026-11-11' },
        body: undefined,
      });
    });

    it('should report that the dashboard could not be loaded', async () => {
      const { result } = renderHookWithProviders(
        () => useLuDashboard({ date: '2026-11-10' }),
        { mocks: [mockGetLuDashboard({ status: 500 })] }
      );

      await waitFor(() => expect(result.current.isError).toBe(true));
    });
  });
});
