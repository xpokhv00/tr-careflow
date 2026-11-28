import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHookWithProviders } from '../../test/renderWithProviders';
import { useMediaQuery } from './useMediaQuery';

type MediaQueryStub = {
  setMatches: (matches: boolean) => void;
  removeEventListener: ReturnType<typeof vi.fn>;
};

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([true, false])(
    'should report %s when the media query says so',
    (matches) => {
      mockMediaQuery(matches);

      const { result } = renderHookWithProviders(() =>
        useMediaQuery('(max-width: 1023px)')
      );

      expect(result.current).toBe(matches);
    }
  );

  it('should follow the media query when the screen changes', () => {
    const mediaQuery = mockMediaQuery(false);
    const { result } = renderHookWithProviders(() =>
      useMediaQuery('(max-width: 1023px)')
    );

    act(() => mediaQuery.setMatches(true));

    expect(result.current).toBe(true);
  });

  it('should stop listening when it is no longer used', () => {
    const mediaQuery = mockMediaQuery(false);
    const { unmount } = renderHookWithProviders(() =>
      useMediaQuery('(max-width: 1023px)')
    );

    unmount();

    expect(mediaQuery.removeEventListener).toHaveBeenCalledOnce();
  });
});

function mockMediaQuery(initialMatches: boolean): MediaQueryStub {
  const listeners = new Set<EventListenerOrEventListenerObject>();
  const removeEventListener = vi.fn(
    (_type: string, listener: EventListenerOrEventListenerObject) =>
      listeners.delete(listener)
  );
  let matches = initialMatches;

  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    get matches(): boolean {
      return matches;
    },
    media: query,
    onchange: null,
    addEventListener: (
      _type: string,
      listener: EventListenerOrEventListenerObject
    ): void => {
      listeners.add(listener);
    },
    removeEventListener,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  return {
    setMatches: (nextMatches) => {
      matches = nextMatches;
      listeners.forEach((listener) => {
        if (typeof listener === 'function') {
          listener(new Event('change'));
        }
      });
    },
    removeEventListener,
  };
}
