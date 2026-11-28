import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockArchiveKurz,
  mockCreateKurz,
  mockGetKurzy,
  mockKurz,
  mockRestoreKurz,
  mockUpdateKurz,
} from '../test/mocks/kurz';
import { renderHookWithProviders } from '../test/renderWithProviders';
import {
  useArchiveKurz,
  useCreateKurz,
  useKurzList,
  useRestoreKurz,
  useUpdateKurz,
} from './kurz';

describe('kurz', () => {
  describe('useKurzList', () => {
    it.each([
      [false, 'false'],
      [true, 'true'],
    ])(
      'should request the courses of the series with archived=%s',
      async (archived, archivedQuery) => {
        const onRequest = vi.fn();
        const kurzy = [mockKurz({ serieID: 5, name: 'C1.1' })];

        const { result } = renderHookWithProviders(
          () => useKurzList(5, archived),
          {
            mocks: [
              mockGetKurzy({ serieId: 5, archived, result: kurzy, onRequest }),
            ],
          }
        );

        await waitFor(() => expect(result.current.data).toEqual(kurzy));
        expect(onRequest).toHaveBeenCalledWith({
          query: { archived: archivedQuery },
          body: undefined,
        });
      }
    );

    it('should not request anything for an invalid series id', () => {
      const { result } = renderHookWithProviders(() => useKurzList(0, false));

      expect(result.current.fetchStatus).toBe('idle');
    });
  });

  describe('useCreateKurz', () => {
    it('should post the new course and reload the courses of the series', async () => {
      const onRequest = vi.fn();
      const created = mockKurz({ kurzID: 2, serieID: 5, name: 'Nový kurz' });
      const { result } = renderHookWithProviders(
        () => ({ list: useKurzList(5, false), create: useCreateKurz(5) }),
        {
          mocks: [
            mockGetKurzy({ serieId: 5, result: [] }),
            mockCreateKurz({ serieId: 5, result: created, onRequest }),
            mockGetKurzy({ serieId: 5, result: [created] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() =>
        result.current.create.mutateAsync({
          serieId: 5,
          name: 'Nový kurz',
          naplanovano: false,
          overeno: false,
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          serieId: 5,
          name: 'Nový kurz',
          naplanovano: false,
          overeno: false,
        },
      });
      await waitFor(() => expect(result.current.list.data).toEqual([created]));
    });
  });

  describe('useUpdateKurz', () => {
    it('should show the change immediately and then the saved course', async () => {
      const original = mockKurz({ kurzID: 2, serieID: 5, naplanovano: false });
      const saved = mockKurz({ kurzID: 2, serieID: 5, naplanovano: true });
      const { result } = renderHookWithProviders(
        () => ({ list: useKurzList(5, false), update: useUpdateKurz(5) }),
        {
          mocks: [
            mockGetKurzy({ serieId: 5, result: [original] }),
            mockUpdateKurz({ serieId: 5, result: saved }),
            mockGetKurzy({ serieId: 5, result: [saved] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      act(() =>
        result.current.update.mutate({
          kurzId: 2,
          name: original.name,
          naplanovano: true,
          overeno: false,
        })
      );

      await waitFor(() =>
        expect(result.current.list.data?.[0]?.naplanovano).toBe(true)
      );
      await waitFor(() => expect(result.current.update.isSuccess).toBe(true));
      await waitFor(() => expect(result.current.list.data).toEqual([saved]));
    });

    it('should roll the change back when saving fails', async () => {
      const original = mockKurz({ kurzID: 2, serieID: 5, name: 'C1.1' });
      const { result } = renderHookWithProviders(
        () => ({ list: useKurzList(5, false), update: useUpdateKurz(5) }),
        {
          mocks: [
            mockGetKurzy({ serieId: 5, result: [original] }),
            mockUpdateKurz({ serieId: 5, result: original, status: 500 }),
            mockGetKurzy({ serieId: 5, result: [original] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      act(() =>
        result.current.update.mutate({
          kurzId: 2,
          name: 'Přejmenovaný',
          naplanovano: false,
          overeno: false,
        })
      );

      await waitFor(() => expect(result.current.update.isError).toBe(true));
      await waitFor(() => expect(result.current.list.data).toEqual([original]));
    });
  });

  describe('useArchiveKurz', () => {
    it('should delete the course and reload the courses of the series', async () => {
      const kurz = mockKurz({ kurzID: 2, serieID: 5 });
      const { result } = renderHookWithProviders(
        () => ({ list: useKurzList(5, false), archive: useArchiveKurz(5) }),
        {
          mocks: [
            mockGetKurzy({ serieId: 5, result: [kurz] }),
            mockArchiveKurz({ serieId: 5, kurzId: 2 }),
            mockGetKurzy({ serieId: 5, result: [] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() => result.current.archive.mutateAsync(2));

      await waitFor(() => expect(result.current.list.data).toEqual([]));
    });
  });

  describe('useRestoreKurz', () => {
    it('should restore the course and reload the courses of the series', async () => {
      const kurz = mockKurz({ kurzID: 2, serieID: 5, aktivni: false });
      const { result } = renderHookWithProviders(
        () => ({ list: useKurzList(5, true), restore: useRestoreKurz(5) }),
        {
          mocks: [
            mockGetKurzy({ serieId: 5, archived: true, result: [kurz] }),
            mockRestoreKurz({ serieId: 5, kurzId: 2 }),
            mockGetKurzy({ serieId: 5, archived: true, result: [] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() => result.current.restore.mutateAsync(2));

      await waitFor(() => expect(result.current.list.data).toEqual([]));
    });
  });
});
