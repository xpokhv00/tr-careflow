import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockArchiveSerie,
  mockRestoreSerie,
  mockSerieListItem,
} from '../../../test/mocks/serie';
import { renderHookWithProviders } from '../../../test/renderWithProviders';
import { useSerieStatusAction } from './useSerieStatusAction';

describe('useSerieStatusAction', () => {
  it('should have no target until a status change is requested', () => {
    const { result } = renderHookWithProviders(() => useSerieStatusAction());

    expect(result.current.target).toBeUndefined();
    expect(result.current.isPending).toBe(false);
    expect(result.current.hasError).toBe(false);
  });

  it('should remember the series whose status change was requested', () => {
    const serie = mockSerieListItem({ serieID: 5 });
    const { result } = renderHookWithProviders(() => useSerieStatusAction());

    act(() => result.current.request(serie));

    expect(result.current.target).toEqual(serie);
  });

  it('should forget the series when the request is cancelled', () => {
    const { result } = renderHookWithProviders(() => useSerieStatusAction());
    act(() => result.current.request(mockSerieListItem()));

    act(() => result.current.cancel());

    expect(result.current.target).toBeUndefined();
  });

  describe('when the change of an active series is confirmed', () => {
    it('should archive it, report the change and forget the series', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({ serieID: 5, archivovano: false });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        { mocks: [mockArchiveSerie({ serieId: 5 })] }
      );
      act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(result.current.target).toBeUndefined());
      expect(onStatusChanged).toHaveBeenCalledWith(serie);
    });
  });

  describe('when the change of an archived series is confirmed', () => {
    it('should restore it', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({ serieID: 5, archivovano: true });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        { mocks: [mockRestoreSerie({ serieId: 5 })] }
      );
      act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(onStatusChanged).toHaveBeenCalledWith(serie));
    });
  });

  describe('when the change fails', () => {
    it('should keep the series and report the error', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({ serieID: 5 });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        { mocks: [mockArchiveSerie({ serieId: 5, status: 500 })] }
      );
      act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(result.current.hasError).toBe(true));
      expect(result.current.target).toEqual(serie);
      expect(onStatusChanged).not.toHaveBeenCalled();
    });

    it('should clear the error when another change is requested', async () => {
      const serie = mockSerieListItem({ serieID: 5 });
      const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
        mocks: [mockArchiveSerie({ serieId: 5, status: 500 })],
      });
      act(() => result.current.request(serie));
      act(() => result.current.confirm());
      await waitFor(() => expect(result.current.hasError).toBe(true));

      act(() => result.current.request(serie));

      await waitFor(() => expect(result.current.hasError).toBe(false));
    });
  });
});
