import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockImportZaznam,
  mockZamitnoutImport,
  mockZpracovatImport,
} from '../../../test/mocks/import';
import { renderHookWithProviders } from '../../../test/renderWithProviders';
import { useImportAction } from './useImportAction';

describe('useImportAction', () => {
  it('should have no result, no pending action and no error at first', () => {
    const { result } = renderHookWithProviders(() => useImportAction());

    expect(result.current.result).toBeUndefined();
    expect(result.current.pendingKind).toBeUndefined();
    expect(result.current.errorMessages).toBeUndefined();
  });

  describe('when records are confirmed', () => {
    it('should send their ids and keep the outcome with the records', async () => {
      const onRequest = vi.fn();
      const zaznamy = [
        mockImportZaznam({ importZaznamID: 4 }),
        mockImportZaznam({ importZaznamID: 5 }),
      ];
      const vysledky = [
        { importZaznamID: 4, stav: 'Zpracovano' as const, serieID: 9 },
        { importZaznamID: 5, stav: 'Duplicita' as const },
      ];
      const { result } = renderHookWithProviders(() => useImportAction(), {
        mocks: [mockZpracovatImport({ result: vysledky, onRequest })],
      });

      act(() => result.current.run('zpracovat', zaznamy));

      await waitFor(() =>
        expect(result.current.result).toEqual({
          kind: 'zpracovat',
          zaznamy,
          vysledky,
        })
      );
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { ids: [4, 5] },
      });
    });
  });

  describe('when records are rejected', () => {
    it('should send their ids to the rejection endpoint', async () => {
      const onRequest = vi.fn();
      const zaznamy = [mockImportZaznam({ importZaznamID: 4 })];
      const { result } = renderHookWithProviders(() => useImportAction(), {
        mocks: [mockZamitnoutImport({ onRequest })],
      });

      act(() => result.current.run('zamitnout', zaznamy));

      await waitFor(() =>
        expect(result.current.result?.kind).toBe('zamitnout')
      );
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: { ids: [4] } });
    });
  });

  describe('when no record is selected', () => {
    it('should not send anything', () => {
      const { result } = renderHookWithProviders(() => useImportAction());

      act(() => result.current.run('zpracovat', []));

      expect(result.current.pendingKind).toBeUndefined();
    });
  });

  describe('when the result is closed', () => {
    it('should forget it', async () => {
      const { result } = renderHookWithProviders(() => useImportAction(), {
        mocks: [mockZpracovatImport()],
      });
      act(() => result.current.run('zpracovat', [mockImportZaznam()]));
      await waitFor(() => expect(result.current.result).toBeDefined());

      act(() => result.current.closeResult());

      expect(result.current.result).toBeUndefined();
    });
  });

  describe('when the action fails', () => {
    it('should report the messages of the API and keep no result', async () => {
      const { result } = renderHookWithProviders(() => useImportAction(), {
        mocks: [
          mockZpracovatImport({
            status: 400,
            errorBody: { error: 'Záznam už byl zpracován' },
          }),
        ],
      });

      act(() => result.current.run('zpracovat', [mockImportZaznam()]));

      await waitFor(() =>
        expect(result.current.errorMessages).toEqual([
          'Záznam už byl zpracován',
        ])
      );
      expect(result.current.result).toBeUndefined();
    });

    it('should forget the error when another action starts', async () => {
      const { result } = renderHookWithProviders(() => useImportAction(), {
        mocks: [mockZpracovatImport({ status: 500 }), mockZamitnoutImport()],
      });
      act(() => result.current.run('zpracovat', [mockImportZaznam()]));
      await waitFor(() => expect(result.current.errorMessages).toEqual([]));

      act(() => result.current.run('zamitnout', [mockImportZaznam()]));

      await waitFor(() => expect(result.current.errorMessages).toBeUndefined());
    });
  });
});
