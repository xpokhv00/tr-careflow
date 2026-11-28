import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetLuDashboard,
  mockLuDashboard,
} from '../../../test/mocks/luDashboard';
import { renderHookWithProviders } from '../../../test/renderWithProviders';
import { useSelectedLuDashboard } from './useSelectedLuDashboard';

describe('useSelectedLuDashboard', () => {
  it('should load the dashboard of the current day in Prague', async () => {
    const onRequest = vi.fn();
    const dashboard = mockLuDashboard({ date: '2026-11-11' });

    const { result } = renderHookWithProviders(
      () => useSelectedLuDashboard(new Date('2026-11-10T23:30:00Z')),
      { mocks: [mockGetLuDashboard({ result: dashboard, onRequest })] }
    );

    expect(result.current.date).toBe('2026-11-11');
    expect(result.current.dashboard).toBeUndefined();
    expect(result.current.hasLoadError).toBe(false);
    await waitFor(() => expect(result.current.dashboard).toEqual(dashboard));
    expect(onRequest).toHaveBeenCalledWith({
      query: { date: '2026-11-11' },
      body: undefined,
    });
  });

  describe('when another day is selected', () => {
    it('should load the dashboard of that day', async () => {
      const dashboard = mockLuDashboard({ date: '2026-11-13' });
      const { result } = renderHookWithProviders(
        () => useSelectedLuDashboard(new Date('2026-11-10T08:00:00+01:00')),
        {
          mocks: [
            mockGetLuDashboard({ date: '2026-11-10' }),
            mockGetLuDashboard({ date: '2026-11-13', result: dashboard }),
          ],
        }
      );
      await waitFor(() => expect(result.current.dashboard).toBeDefined());

      act(() => result.current.selectDate('2026-11-13'));

      expect(result.current.date).toBe('2026-11-13');
      expect(result.current.dashboard).toBeUndefined();
      await waitFor(() => expect(result.current.dashboard).toEqual(dashboard));
    });
  });

  describe('when the dashboard cannot be loaded', () => {
    it('should report the error and keep the selected day', async () => {
      const { result } = renderHookWithProviders(
        () => useSelectedLuDashboard(new Date('2026-11-10T08:00:00+01:00')),
        { mocks: [mockGetLuDashboard({ status: 500 })] }
      );

      await waitFor(() => expect(result.current.hasLoadError).toBe(true));
      expect(result.current.date).toBe('2026-11-10');
      expect(result.current.dashboard).toBeUndefined();
    });

    it('should load it again on request', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(
        () => useSelectedLuDashboard(new Date('2026-11-10T08:00:00+01:00')),
        {
          mocks: [
            mockGetLuDashboard({ status: 500 }),
            mockGetLuDashboard({ onRequest }),
          ],
        }
      );
      await waitFor(() => expect(result.current.hasLoadError).toBe(true));

      act(() => result.current.reload());

      await waitFor(() =>
        expect(result.current.dashboard).toEqual(mockLuDashboard())
      );
      expect(result.current.hasLoadError).toBe(false);
      expect(onRequest).toHaveBeenCalledWith({
        query: { date: '2026-11-10' },
        body: undefined,
      });
    });
  });

  describe('when a loaded dashboard cannot be loaded again', () => {
    it('should keep the dashboard and report the error', async () => {
      const { result } = renderHookWithProviders(
        () => useSelectedLuDashboard(new Date('2026-11-10T08:00:00+01:00')),
        {
          mocks: [mockGetLuDashboard(), mockGetLuDashboard({ status: 500 })],
        }
      );
      await waitFor(() => expect(result.current.dashboard).toBeDefined());

      act(() => result.current.reload());

      await waitFor(() => expect(result.current.hasLoadError).toBe(true));
      expect(result.current.dashboard).toEqual(mockLuDashboard());
      expect(result.current.isReloading).toBe(false);
    });
  });
});
