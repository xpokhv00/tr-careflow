import { act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderHookWithProviders } from '../../../test/renderWithProviders';
import { useCodebookEditor } from './useCodebookEditor';

const ENTRY = { id: 4, name: 'LU4', note: undefined, aktivni: true };

describe('useCodebookEditor', () => {
  it('should be closed until the user creates or edits an entry', () => {
    const { result } = renderHookWithProviders(() =>
      useCodebookEditor(vi.fn())
    );

    expect(result.current.isOpen).toBe(false);
    expect(result.current.entry).toBeUndefined();
  });

  describe('when the user creates an entry', () => {
    it('should open without an entry and announce the opening', () => {
      const onOpen = vi.fn();
      const { result } = renderHookWithProviders(() =>
        useCodebookEditor(onOpen)
      );

      act(() => result.current.create());

      expect(result.current.isOpen).toBe(true);
      expect(result.current.entry).toBeUndefined();
      expect(onOpen).toHaveBeenCalledOnce();
    });
  });

  describe('when the user edits an entry', () => {
    it('should open with that entry and announce the opening', () => {
      const onOpen = vi.fn();
      const { result } = renderHookWithProviders(() =>
        useCodebookEditor(onOpen)
      );

      act(() => result.current.edit(ENTRY));

      expect(result.current.isOpen).toBe(true);
      expect(result.current.entry).toEqual(ENTRY);
      expect(onOpen).toHaveBeenCalledOnce();
    });
  });

  describe('when the editor is closed', () => {
    it('should forget the edited entry', () => {
      const { result } = renderHookWithProviders(() =>
        useCodebookEditor(vi.fn())
      );
      act(() => result.current.edit(ENTRY));

      act(() => result.current.close());

      expect(result.current.isOpen).toBe(false);
      expect(result.current.entry).toBeUndefined();
    });
  });
});
