import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetImportDavky,
  mockGetImportZaznamy,
  mockImportDavka,
  mockImportZaznam,
  mockNacistDavkuZnovu,
  mockZamitnoutImport,
  mockZpracovatImport,
} from '../test/mocks/import';
import { mockPagedResult } from '../test/mocks/paging';
import { renderHookWithProviders } from '../test/renderWithProviders';
import {
  useImportDavky,
  useImportList,
  useNacistDavkuZnovu,
  useRefreshImports,
  useZamitnoutImport,
  useZpracovatImport,
} from './import';

describe('import', () => {
  describe('useImportList', () => {
    it('should request the records in the given state', async () => {
      const onRequest = vi.fn();
      const page = mockPagedResult([mockImportZaznam({ stav: 'Prijato' })]);

      const { result } = renderHookWithProviders(
        () => useImportList('Prijato'),
        { mocks: [mockGetImportZaznamy({ result: page, onRequest })] }
      );

      await waitFor(() => expect(result.current.data).toEqual(page));
      expect(onRequest).toHaveBeenCalledWith({
        query: { stav: 'Prijato', pageSize: '500' },
        body: undefined,
      });
    });

    it('should request records in every state when no state is given', async () => {
      const onRequest = vi.fn();

      const { result } = renderHookWithProviders(() => useImportList(), {
        mocks: [mockGetImportZaznamy({ onRequest })],
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(onRequest).toHaveBeenCalledWith({
        query: { pageSize: '500' },
        body: undefined,
      });
    });
  });

  describe('useImportDavky', () => {
    it('should return the received batches', async () => {
      const onRequest = vi.fn();
      const page = mockPagedResult([mockImportDavka({ typ: 'CSV' })]);

      const { result } = renderHookWithProviders(() => useImportDavky(), {
        mocks: [mockGetImportDavky({ result: page, onRequest })],
      });

      await waitFor(() => expect(result.current.data).toEqual(page));
      expect(onRequest).toHaveBeenCalledWith({
        query: { pageSize: '200' },
        body: undefined,
      });
    });
  });

  describe('useRefreshImports', () => {
    it('should reload the records and the batches', async () => {
      const nothing = mockPagedResult([]);
      const arrived = mockPagedResult([
        mockImportZaznam({ importZaznamID: 7 }),
      ]);
      const batches = mockPagedResult([mockImportDavka({ importDavkaID: 2 })]);
      const { result } = renderHookWithProviders(
        () => ({
          list: useImportList('Prijato'),
          davky: useImportDavky(),
          refresh: useRefreshImports(),
        }),
        {
          mocks: [
            mockGetImportZaznamy({ result: nothing }),
            mockGetImportDavky({ result: nothing }),
            mockGetImportZaznamy({ result: arrived }),
            mockGetImportDavky({ result: batches }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.data).toEqual(nothing));
      await waitFor(() => expect(result.current.davky.data).toEqual(nothing));

      await act(() => result.current.refresh());

      await waitFor(() => expect(result.current.list.data).toEqual(arrived));
      await waitFor(() => expect(result.current.davky.data).toEqual(batches));
    });
  });

  describe('useZpracovatImport', () => {
    it('should confirm the selected records and reload the waiting records', async () => {
      const onRequest = vi.fn();
      const waiting = mockPagedResult([
        mockImportZaznam({ importZaznamID: 4 }),
      ]);
      const { result } = renderHookWithProviders(
        () => ({
          list: useImportList('Prijato'),
          zpracovat: useZpracovatImport(),
        }),
        {
          mocks: [
            mockGetImportZaznamy({ result: waiting }),
            mockZpracovatImport({
              result: [{ importZaznamID: 4, stav: 'Zpracovano', serieID: 9 }],
              onRequest,
            }),
            mockGetImportZaznamy({ result: mockPagedResult([]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      const outcome = await act(() =>
        result.current.zpracovat.mutateAsync([4])
      );

      expect(outcome).toEqual([
        { importZaznamID: 4, stav: 'Zpracovano', serieID: 9 },
      ]);
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: { ids: [4] } });
      await waitFor(() => expect(result.current.list.data?.items).toEqual([]));
    });
  });

  describe('useZamitnoutImport', () => {
    it('should reject the selected records', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(() => useZamitnoutImport(), {
        mocks: [
          mockZamitnoutImport({
            result: [
              { importZaznamID: 4, stav: 'Zamitnuto' },
              { importZaznamID: 5, stav: 'NotFound' },
            ],
            onRequest,
          }),
        ],
      });

      const outcome = await act(() => result.current.mutateAsync([4, 5]));

      expect(outcome).toEqual([
        { importZaznamID: 4, stav: 'Zamitnuto' },
        { importZaznamID: 5, stav: 'NotFound' },
      ]);
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { ids: [4, 5] },
      });
    });
  });

  describe('useNacistDavkuZnovu', () => {
    it('should ask for the batch to be read again and reload the batches', async () => {
      const failed = mockImportDavka({ importDavkaID: 3, stav: 'Chyba' });
      const requeued = mockImportDavka({ importDavkaID: 3, stav: 'Prijato' });
      const { result } = renderHookWithProviders(
        () => ({ davky: useImportDavky(), znovu: useNacistDavkuZnovu() }),
        {
          mocks: [
            mockGetImportDavky({ result: mockPagedResult([failed]) }),
            mockNacistDavkuZnovu({ result: requeued }),
            mockGetImportDavky({ result: mockPagedResult([requeued]) }),
          ],
        }
      );
      await waitFor(() => expect(result.current.davky.isSuccess).toBe(true));

      const response = await act(() => result.current.znovu.mutateAsync(3));

      expect(response).toEqual(requeued);
      await waitFor(() =>
        expect(result.current.davky.data?.items).toEqual([requeued])
      );
    });
  });
});
