import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockGetPacientDetail, mockPacientDetail } from '../test/mocks/pacient';
import { mockPagedResult } from '../test/mocks/paging';
import {
  mockArchiveSerie,
  mockCreateSerie,
  mockGetSerieDetail,
  mockGetSerieList,
  mockRestoreSerie,
  mockSerieDetail,
  mockSerieListItem,
  mockUpdateSerie,
} from '../test/mocks/serie';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { usePacientDetail } from './pacient';
import {
  useArchiveSerie,
  useCreateSerie,
  useRestoreSerie,
  useSerieDetail,
  useSerieList,
  useUpdateSerie,
} from './serie';

describe('serie', () => {
  describe('useSerieList', () => {
    it('should request a page with the given filters and return it', async () => {
      const onRequest = vi.fn();
      const page = mockPagedResult([mockSerieListItem({ name: 'C1' })], {
        totalCount: 41,
        page: 3,
      });

      const { result } = renderHookWithProviders(
        () =>
          useSerieList({
            page: 3,
            pageSize: 20,
            search: 'Svoboda',
            archivovano: false,
            kPlanovani: true,
          }),
        { mocks: [mockGetSerieList({ result: page, onRequest })] }
      );

      await waitFor(() => expect(result.current.data).toEqual(page));
      expect(onRequest).toHaveBeenCalledWith({
        query: {
          page: '3',
          pageSize: '20',
          search: 'Svoboda',
          archivovano: 'false',
          kPlanovani: 'true',
        },
        body: undefined,
      });
    });

    it('should keep showing the previous page while the next one loads', async () => {
      const firstPage = mockPagedResult([mockSerieListItem({ name: 'C1' })]);
      const secondPage = mockPagedResult([mockSerieListItem({ name: 'C2' })]);
      const { result, rerender } = renderHookWithProviders(
        ({ page }: { page: number }) => useSerieList({ page }),
        {
          initialProps: { page: 1 },
          mocks: [
            mockGetSerieList({ result: firstPage }),
            mockGetSerieList({ result: secondPage }),
          ],
        }
      );
      await waitFor(() => expect(result.current.data).toEqual(firstPage));

      rerender({ page: 2 });

      expect(result.current.data).toEqual(firstPage);
      expect(result.current.isPlaceholderData).toBe(true);
      await waitFor(() => expect(result.current.data).toEqual(secondPage));
    });
  });

  describe('useSerieDetail', () => {
    it('should return the detail of the series', async () => {
      const detail = mockSerieDetail({ serieID: 5, note: 'Poznámka' });

      const { result } = renderHookWithProviders(() => useSerieDetail(5), {
        mocks: [mockGetSerieDetail({ result: detail })],
      });

      await waitFor(() => expect(result.current.data).toEqual(detail));
    });

    it('should report an error when the series does not exist', async () => {
      const { result } = renderHookWithProviders(() => useSerieDetail(99), {
        mocks: [mockGetSerieDetail({ serieId: 99, status: 404 })],
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
    });

    it('should not request anything for an invalid id', () => {
      const { result } = renderHookWithProviders(() => useSerieDetail(0));

      expect(result.current.fetchStatus).toBe('idle');
    });
  });

  describe('useCreateSerie', () => {
    it('should post the new series, return it and reload the list', async () => {
      const onRequest = vi.fn();
      const created = mockSerieDetail({ serieID: 7, name: 'C2' });
      const { result } = renderHookWithProviders(
        () => ({ list: useSerieList({}), create: useCreateSerie() }),
        {
          mocks: [
            mockGetSerieList({ result: mockPagedResult([]) }),
            mockCreateSerie({ result: created, onRequest }),
            mockGetSerieList({ result: mockPagedResult([created]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      const response = await act(() =>
        result.current.create.mutateAsync({
          pacientId: 3,
          name: 'C2',
          ctSimDatum: '2026-03-09',
        })
      );

      expect(response).toEqual(created);
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { pacientId: 3, name: 'C2', ctSimDatum: '2026-03-09' },
      });
      await waitFor(() =>
        expect(result.current.list.data?.items).toEqual([created])
      );
    });

    it('should reload the detail of a patient, which lists their series', async () => {
      const created = mockSerieDetail({ serieID: 7, pacientID: 4, name: 'C2' });
      const { result } = renderHookWithProviders(
        () => ({ pacient: usePacientDetail(4), create: useCreateSerie() }),
        {
          mocks: [
            mockGetPacientDetail({
              result: mockPacientDetail({ pacientID: 4, serie: [] }),
            }),
            mockCreateSerie({ result: created }),
            mockGetPacientDetail({
              result: mockPacientDetail({ pacientID: 4, serie: [created] }),
            }),
          ],
        }
      );
      await waitFor(() => expect(result.current.pacient.isSuccess).toBe(true));

      await act(() =>
        result.current.create.mutateAsync({ pacientId: 4, name: 'C2' })
      );

      await waitFor(() =>
        expect(result.current.pacient.data?.serie).toEqual([created])
      );
    });
  });

  describe('useUpdateSerie', () => {
    it('should put the changes and reload the detail', async () => {
      const onRequest = vi.fn();
      const original = mockSerieDetail({ serieID: 5, name: 'C1' });
      const updated = mockSerieDetail({ serieID: 5, name: 'C1 boost' });
      const { result } = renderHookWithProviders(
        () => ({ detail: useSerieDetail(5), update: useUpdateSerie() }),
        {
          mocks: [
            mockGetSerieDetail({ result: original }),
            mockUpdateSerie({ result: updated, onRequest }),
            mockGetSerieDetail({ result: updated }),
          ],
        }
      );
      await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));

      await act(() =>
        result.current.update.mutateAsync({
          serieId: 5,
          request: { name: 'C1 boost', note: null },
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { name: 'C1 boost', note: null },
      });
      await waitFor(() => expect(result.current.detail.data).toEqual(updated));
    });
  });

  describe('useArchiveSerie', () => {
    it('should archive the series and reload the list', async () => {
      const serie = mockSerieListItem({ serieID: 5 });
      const { result } = renderHookWithProviders(
        () => ({ list: useSerieList({}), archive: useArchiveSerie() }),
        {
          mocks: [
            mockGetSerieList({ result: mockPagedResult([serie]) }),
            mockArchiveSerie({ serieId: 5 }),
            mockGetSerieList({ result: mockPagedResult([]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() => result.current.archive.mutateAsync(5));

      await waitFor(() => expect(result.current.list.data?.items).toEqual([]));
    });
  });

  describe('useRestoreSerie', () => {
    it('should restore the series and reload the list', async () => {
      const archived = mockSerieListItem({ serieID: 5, archivovano: true });
      const restored = mockSerieListItem({ serieID: 5, archivovano: false });
      const { result } = renderHookWithProviders(
        () => ({ list: useSerieList({}), restore: useRestoreSerie() }),
        {
          mocks: [
            mockGetSerieList({ result: mockPagedResult([archived]) }),
            mockRestoreSerie({ serieId: 5 }),
            mockGetSerieList({ result: mockPagedResult([restored]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() => result.current.restore.mutateAsync(5));

      await waitFor(() =>
        expect(result.current.list.data?.items).toEqual([restored])
      );
    });
  });
});
