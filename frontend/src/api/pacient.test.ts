import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockCreatePacient,
  mockGetPacientDetail,
  mockGetPacienti,
  mockPacient,
  mockPacientDetail,
} from '../test/mocks/pacient';
import { mockPagedResult } from '../test/mocks/paging';
import { mockSerieListItem } from '../test/mocks/serie';
import { renderHookWithProviders } from '../test/renderWithProviders';
import {
  useCreatePacient,
  useFetchPacientDetail,
  usePacientDetail,
  usePacientPickerList,
} from './pacient';

describe('pacient', () => {
  describe('usePacientPickerList', () => {
    it('should request one large page and return its patients', async () => {
      const onRequest = vi.fn();
      const pacienti = [
        mockPacient({ pacientID: 1, fullName: 'Svoboda Petr' }),
        mockPacient({ pacientID: 2, fullName: 'Černá Eva' }),
      ];

      const { result } = renderHookWithProviders(() => usePacientPickerList(), {
        mocks: [
          mockGetPacienti({ result: mockPagedResult(pacienti), onRequest }),
        ],
      });

      await waitFor(() => expect(result.current.data).toEqual(pacienti));
      expect(onRequest).toHaveBeenCalledWith({
        query: { pageSize: '500' },
        body: undefined,
      });
    });
  });

  describe('usePacientDetail', () => {
    it('should return the patient with their series', async () => {
      const detail = mockPacientDetail({
        pacientID: 4,
        serie: [mockSerieListItem({ pacientID: 4, name: 'C1' })],
      });

      const { result } = renderHookWithProviders(() => usePacientDetail(4), {
        mocks: [mockGetPacientDetail({ result: detail })],
      });

      await waitFor(() => expect(result.current.data).toEqual(detail));
    });

    it('should not request anything for an invalid id', () => {
      const { result } = renderHookWithProviders(() => usePacientDetail(0));

      expect(result.current.fetchStatus).toBe('idle');
    });
  });

  describe('useFetchPacientDetail', () => {
    it('should request the patient again even when the detail is already loaded', async () => {
      const loaded = mockPacientDetail({ pacientID: 4, serie: [] });
      const fresh = mockPacientDetail({
        pacientID: 4,
        serie: [mockSerieListItem({ pacientID: 4, name: 'C1' })],
      });
      const { result } = renderHookWithProviders(
        () => ({ detail: usePacientDetail(4), fetch: useFetchPacientDetail() }),
        {
          mocks: [
            mockGetPacientDetail({ result: loaded }),
            mockGetPacientDetail({ result: fresh }),
          ],
        }
      );
      await waitFor(() => expect(result.current.detail.data).toEqual(loaded));

      const fetched = await act(() => result.current.fetch(4));

      expect(fetched).toEqual(fresh);
      await waitFor(() => expect(result.current.detail.data).toEqual(fresh));
    });

    it('should reject when the patient cannot be loaded', async () => {
      const { result } = renderHookWithProviders(
        () => useFetchPacientDetail(),
        { mocks: [mockGetPacientDetail({ pacientId: 4, status: 500 })] }
      );

      await expect(result.current(4)).rejects.toThrow(
        'Request failed with status code 500'
      );
    });
  });

  describe('useCreatePacient', () => {
    it('should post the new patient and reload the picker list', async () => {
      const onRequest = vi.fn();
      const created = mockPacient({ pacientID: 9, fullName: 'Černá Eva' });
      const { result } = renderHookWithProviders(
        () => ({ picker: usePacientPickerList(), create: useCreatePacient() }),
        {
          mocks: [
            mockGetPacienti({ result: mockPagedResult([]) }),
            mockCreatePacient({ result: created, onRequest }),
            mockGetPacienti({ result: mockPagedResult([created]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.picker.isSuccess).toBe(true));

      await act(() =>
        result.current.create.mutateAsync({
          rodneCislo: '855101/1234',
          lastName: 'Černá',
          firstName: 'Eva',
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          rodneCislo: '855101/1234',
          lastName: 'Černá',
          firstName: 'Eva',
        },
      });
      await waitFor(() =>
        expect(result.current.picker.data).toEqual([created])
      );
    });
  });
});
