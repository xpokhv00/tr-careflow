import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockAcquirePacientEditLock,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../test/mocks/pacientEditLock';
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
    expect(result.current.isLocking).toBe(false);
    expect(result.current.lockFailure).toBeUndefined();
  });

  describe('when a status change is requested', () => {
    it('should lock the patient and remember the series', async () => {
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });

      await act(() => result.current.request(serie));

      expect(result.current.target).toEqual(serie);
      expect(result.current.lockFailure).toBeUndefined();
    });

    it('should say that it is locking until the API answers', async () => {
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });

      let requesting = Promise.resolve();
      act(() => {
        requesting = result.current.request(serie);
      });

      expect(result.current.isLocking).toBe(true);
      expect(result.current.target).toBeUndefined();
      await act(() => requesting);
      expect(result.current.isLocking).toBe(false);
    });

    it('should report who is editing the patient and remember nothing when the patient is locked', async () => {
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
        mocks: [
          mockAcquirePacientEditLock({
            pacientId: 7,
            ...mockPacientLockedBy('Novák Jan'),
          }),
        ],
      });

      await act(() => result.current.request(serie));

      expect(result.current.target).toBeUndefined();
      expect(result.current.lockFailure).toEqual({
        reason: 'heldByOther',
        holder: 'Novák Jan',
      });
    });
  });

  it('should forget the series and release the lock when the request is cancelled', async () => {
    const onRelease = vi.fn();
    const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
      mocks: [
        mockAcquirePacientEditLock({ pacientId: 7 }),
        mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
      ],
    });
    await act(() =>
      result.current.request(mockSerieListItem({ pacientID: 7 }))
    );

    act(() => result.current.cancel());

    expect(result.current.target).toBeUndefined();
    await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
  });

  describe('when the change of an active series is confirmed', () => {
    it('should archive it, report the change, forget the series and release the lock', async () => {
      const onStatusChanged = vi.fn();
      const onRelease = vi.fn();
      const serie = mockSerieListItem({
        serieID: 5,
        pacientID: 7,
        archivovano: false,
      });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        {
          mocks: [
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockArchiveSerie({ serieId: 5 }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );
      await act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(result.current.target).toBeUndefined());
      expect(onStatusChanged).toHaveBeenCalledWith(serie);
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });
  });

  describe('when the change of an archived series is confirmed', () => {
    it('should restore it', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({
        serieID: 5,
        pacientID: 7,
        archivovano: true,
      });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        {
          mocks: [
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockRestoreSerie({ serieId: 5 }),
            mockReleasePacientEditLock({ pacientId: 7 }),
          ],
        }
      );
      await act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(onStatusChanged).toHaveBeenCalledWith(serie));
      await waitFor(() => expect(result.current.target).toBeUndefined());
    });
  });

  describe('when the change fails', () => {
    it('should keep the series and report the error', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        {
          mocks: [
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockArchiveSerie({ serieId: 5, status: 500 }),
          ],
        }
      );
      await act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() => expect(result.current.hasError).toBe(true));
      expect(result.current.target).toEqual(serie);
      expect(onStatusChanged).not.toHaveBeenCalled();
    });

    it('should clear the error when another change is requested', async () => {
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(() => useSerieStatusAction(), {
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockArchiveSerie({ serieId: 5, status: 500 }),
        ],
      });
      await act(() => result.current.request(serie));
      act(() => result.current.confirm());
      await waitFor(() => expect(result.current.hasError).toBe(true));

      await act(() => result.current.request(serie));

      await waitFor(() => expect(result.current.hasError).toBe(false));
    });
  });

  describe('when the lock is lost while the change is being saved', () => {
    it('should forget the series and report who is editing the patient', async () => {
      const onStatusChanged = vi.fn();
      const serie = mockSerieListItem({ serieID: 5, pacientID: 7 });
      const { result } = renderHookWithProviders(
        () => useSerieStatusAction(onStatusChanged),
        {
          mocks: [
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockArchiveSerie({
              serieId: 5,
              ...mockPacientLockedBy('Horáková Eva'),
            }),
          ],
        }
      );
      await act(() => result.current.request(serie));

      act(() => result.current.confirm());

      await waitFor(() =>
        expect(result.current.lockFailure).toEqual({
          reason: 'heldByOther',
          holder: 'Horáková Eva',
        })
      );
      expect(result.current.target).toBeUndefined();
      expect(onStatusChanged).not.toHaveBeenCalled();
    });
  });
});
