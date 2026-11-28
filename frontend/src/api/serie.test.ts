import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockGetPacientDetail, mockPacientDetail } from '../test/mocks/pacient';
import { mockPagedResult } from '../test/mocks/paging';
import {
  mockArchiveSerie,
  mockCreateSerie,
  mockGetSerieDetail,
  mockGetSerieList,
  mockRecordSerieStage,
  mockRestoreSerie,
  mockSerieDetail,
  mockSerieListItem,
  mockUpdateSerie,
  mockWorkflow,
} from '../test/mocks/serie';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { usePacientDetail } from './pacient';
import {
  useArchiveSerie,
  useCreateSerie,
  useRecordSerieStage,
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

  describe('useRecordSerieStage', () => {
    it('should post the stage without a time and reload the detail', async () => {
      const onRequest = vi.fn();
      const original = mockSerieDetail({ serieID: 5 });
      const recorded = mockSerieDetail({
        serieID: 5,
        workflow: mockWorkflow({
          step2Stazeni: { done: true, datumCas: '2026-03-03T08:15:00' },
          completedSteps: 1,
        }),
      });
      const { result } = renderHookWithProviders(
        () => ({ detail: useSerieDetail(5), record: useRecordSerieStage() }),
        {
          mocks: [
            mockGetSerieDetail({ result: original }),
            mockRecordSerieStage({ serieId: 5, stage: 'Stazeni', onRequest }),
            mockGetSerieDetail({ result: recorded }),
          ],
        }
      );
      await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));

      await act(() =>
        result.current.record.mutateAsync({
          serieId: 5,
          stage: 'Stazeni',
          request: {},
        })
      );

      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: {} });
      await waitFor(() => expect(result.current.detail.data).toEqual(recorded));
    });

    it('should post the planning with the time it is planned for', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(() => useRecordSerieStage(), {
        mocks: [
          mockRecordSerieStage({ serieId: 5, stage: 'Planovani', onRequest }),
        ],
      });

      await act(() =>
        result.current.mutateAsync({
          serieId: 5,
          stage: 'Planovani',
          request: { plannedAt: '2026-03-10T07:00:00' },
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { plannedAt: '2026-03-10T07:00:00' },
      });
    });

    it('should reload the list and the detail of a patient, which show the workflow', async () => {
      const serie = mockSerieListItem({ serieID: 5, pacientID: 4 });
      const started = mockSerieListItem({
        serieID: 5,
        pacientID: 4,
        zahajeniDatum: '2026-03-20',
      });
      const { result } = renderHookWithProviders(
        () => ({
          list: useSerieList({}),
          pacient: usePacientDetail(4),
          record: useRecordSerieStage(),
        }),
        {
          mocks: [
            mockGetSerieList({ result: mockPagedResult([serie]) }),
            mockGetPacientDetail({
              result: mockPacientDetail({ pacientID: 4, serie: [serie] }),
            }),
            mockRecordSerieStage({ serieId: 5, stage: 'Zahajeni' }),
            mockGetSerieList({ result: mockPagedResult([started]) }),
            mockGetPacientDetail({
              result: mockPacientDetail({ pacientID: 4, serie: [started] }),
            }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
      await waitFor(() => expect(result.current.pacient.isSuccess).toBe(true));

      await act(() =>
        result.current.record.mutateAsync({
          serieId: 5,
          stage: 'Zahajeni',
          request: {},
        })
      );

      await waitFor(() =>
        expect(result.current.list.data?.items).toEqual([started])
      );
      await waitFor(() =>
        expect(result.current.pacient.data?.serie).toEqual([started])
      );
    });

    it('should report the refusal of the API', async () => {
      const { result } = renderHookWithProviders(() => useRecordSerieStage(), {
        mocks: [
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Zakresleni',
            status: 403,
            errorBody: { error: 'Zakreslení může měnit pouze lékař.' },
          }),
        ],
      });

      act(() =>
        result.current.mutate({ serieId: 5, stage: 'Zakresleni', request: {} })
      );

      await waitFor(() => expect(result.current.isError).toBe(true));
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
