import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockCreateLokalita,
  mockCreateTechnika,
  mockCreateUrychlovac,
  mockGetLokality,
  mockGetTechniky,
  mockGetUrychlovace,
  mockGetUzivatele,
  mockLokalita,
  mockTechnika,
  mockUpdateLokalita,
  mockUpdateTechnika,
  mockUpdateUrychlovac,
  mockUrychlovac,
  mockUzivatel,
} from '../test/mocks/codebooks';
import { renderHookWithProviders } from '../test/renderWithProviders';
import {
  useAllUzivatele,
  useLokality,
  useSaveLokalita,
  useSaveTechnika,
  useSaveUrychlovac,
  useTechniky,
  useUrychlovace,
  useUzivatele,
} from './codebooks';

describe('codebooks', () => {
  describe('useUzivatele', () => {
    it('should request active users of the given role', async () => {
      const onRequest = vi.fn();
      const lekari = [mockUzivatel({ uzivatelID: 3, role: 'Lekar' })];

      const { result } = renderHookWithProviders(() => useUzivatele('Lekar'), {
        mocks: [mockGetUzivatele({ result: lekari, onRequest })],
      });

      await waitFor(() => expect(result.current.data).toEqual(lekari));
      expect(onRequest).toHaveBeenCalledWith({
        query: { aktivni: 'true', role: 'Lekar' },
        body: undefined,
      });
    });

    it('should request active users of every role when no role is given', async () => {
      const onRequest = vi.fn();

      const { result } = renderHookWithProviders(() => useUzivatele(), {
        mocks: [mockGetUzivatele({ onRequest })],
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(onRequest).toHaveBeenCalledWith({
        query: { aktivni: 'true' },
        body: undefined,
      });
    });
  });

  describe('useAllUzivatele', () => {
    it('should request the users of every role, active or not', async () => {
      const onRequest = vi.fn();
      const uzivatele = [
        mockUzivatel({ uzivatelID: 3, role: 'Lekar', aktivni: false }),
        mockUzivatel({ uzivatelID: 4, role: 'Fyzik', aktivni: true }),
      ];

      const { result } = renderHookWithProviders(() => useAllUzivatele(), {
        mocks: [mockGetUzivatele({ result: uzivatele, onRequest })],
      });

      await waitFor(() => expect(result.current.data).toEqual(uzivatele));
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
    });

    it('should not share the result with the list of active users', async () => {
      const active = [mockUzivatel({ uzivatelID: 4, aktivni: true })];
      const everyone = [
        ...active,
        mockUzivatel({ uzivatelID: 3, aktivni: false }),
      ];

      const { result } = renderHookWithProviders(
        () => ({ active: useUzivatele(), everyone: useAllUzivatele() }),
        {
          mocks: [
            mockGetUzivatele({ result: active }),
            mockGetUzivatele({ result: everyone }),
          ],
        }
      );

      await waitFor(() => expect(result.current.active.data).toEqual(active));
      await waitFor(() =>
        expect(result.current.everyone.data).toEqual(everyone)
      );
    });
  });

  describe('useLokality', () => {
    it('should return every locality when no filter is given', async () => {
      const onRequest = vi.fn();
      const lokality = [mockLokalita({ name: 'Prsa' })];

      const { result } = renderHookWithProviders(() => useLokality(), {
        mocks: [mockGetLokality({ result: lokality, onRequest })],
      });

      await waitFor(() => expect(result.current.data).toEqual(lokality));
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
    });

    it('should request only active localities when asked to', async () => {
      const onRequest = vi.fn();

      const { result } = renderHookWithProviders(() => useLokality(true), {
        mocks: [mockGetLokality({ onRequest })],
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(onRequest).toHaveBeenCalledWith({
        query: { aktivni: 'true' },
        body: undefined,
      });
    });
  });

  describe('useTechniky', () => {
    it('should return the techniques', async () => {
      const techniky = [mockTechnika({ name: 'IMRT' })];

      const { result } = renderHookWithProviders(() => useTechniky(), {
        mocks: [mockGetTechniky({ result: techniky })],
      });

      await waitFor(() => expect(result.current.data).toEqual(techniky));
    });
  });

  describe('useUrychlovace', () => {
    it('should return the accelerators', async () => {
      const urychlovace = [mockUrychlovac({ name: 'Halcyon' })];

      const { result } = renderHookWithProviders(() => useUrychlovace(), {
        mocks: [mockGetUrychlovace({ result: urychlovace })],
      });

      await waitFor(() => expect(result.current.data).toEqual(urychlovace));
    });
  });

  describe('useSaveLokalita', () => {
    it('should create a locality without an id and reload the localities', async () => {
      const onRequest = vi.fn();
      const created = mockLokalita({ lokalitaID: 8, name: 'Plíce' });
      const { result } = renderHookWithProviders(
        () => ({ list: useLokality(), save: useSaveLokalita() }),
        {
          mocks: [
            mockGetLokality({ result: [] }),
            mockCreateLokalita({ result: created, onRequest }),
            mockGetLokality({ result: [created] }),
          ],
        }
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

      await act(() =>
        result.current.save.mutateAsync({ name: 'Plíce', aktivni: true })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { name: 'Plíce', aktivni: true },
      });
      await waitFor(() => expect(result.current.list.data).toEqual([created]));
    });

    it('should update a locality that has an id', async () => {
      const onRequest = vi.fn();
      const updated = mockLokalita({ lokalitaID: 8, name: 'Plíce', note: 'L' });
      const { result } = renderHookWithProviders(() => useSaveLokalita(), {
        mocks: [mockUpdateLokalita({ result: updated, onRequest })],
      });

      const response = await act(() =>
        result.current.mutateAsync({
          id: 8,
          name: 'Plíce',
          note: 'L',
          aktivni: true,
        })
      );

      expect(response).toEqual(updated);
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { id: 8, name: 'Plíce', note: 'L', aktivni: true },
      });
    });
  });

  describe('useSaveTechnika', () => {
    it('should create a technique without an id', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(() => useSaveTechnika(), {
        mocks: [mockCreateTechnika({ onRequest })],
      });

      await act(() =>
        result.current.mutateAsync({
          name: 'SBRT',
          planningDays: 5,
          aktivni: true,
          requiresVerification: true,
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          name: 'SBRT',
          planningDays: 5,
          aktivni: true,
          requiresVerification: true,
        },
      });
    });

    it('should update a technique that has an id', async () => {
      const updated = mockTechnika({ technikaID: 4, name: 'SBRT' });
      const { result } = renderHookWithProviders(() => useSaveTechnika(), {
        mocks: [mockUpdateTechnika({ result: updated })],
      });

      const response = await act(() =>
        result.current.mutateAsync({
          id: 4,
          name: 'SBRT',
          aktivni: true,
          requiresVerification: false,
        })
      );

      expect(response).toEqual(updated);
    });
  });

  describe('useSaveUrychlovac', () => {
    it('should create an accelerator without an id', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(() => useSaveUrychlovac(), {
        mocks: [mockCreateUrychlovac({ onRequest })],
      });

      await act(() =>
        result.current.mutateAsync({ name: 'Halcyon', aktivni: false })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { name: 'Halcyon', aktivni: false },
      });
    });

    it('should update an accelerator that has an id', async () => {
      const updated = mockUrychlovac({ urychlovacID: 2, name: 'Halcyon' });
      const { result } = renderHookWithProviders(() => useSaveUrychlovac(), {
        mocks: [mockUpdateUrychlovac({ result: updated })],
      });

      const response = await act(() =>
        result.current.mutateAsync({ id: 2, name: 'Halcyon', aktivni: true })
      );

      expect(response).toEqual(updated);
    });
  });
});
