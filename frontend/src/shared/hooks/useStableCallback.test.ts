import { describe, expect, it, vi } from 'vitest';
import { renderHookWithProviders } from '../../test/renderWithProviders';
import { useStableCallback } from './useStableCallback';

type Handler = (serieName: string) => string;

describe('useStableCallback', () => {
  it('should pass the arguments to the callback and return its result', () => {
    const callback = vi.fn((serieName: string) => `Série ${serieName}`);
    const { result } = renderHookWithProviders(() =>
      useStableCallback(callback)
    );

    expect(result.current('C1')).toBe('Série C1');
    expect(callback).toHaveBeenCalledWith('C1');
  });

  it('should stay the same function when the callback changes', () => {
    const { result, rerender } = renderHookWithProviders(
      (callback: Handler) => useStableCallback(callback),
      { initialProps: (serieName: string) => `první ${serieName}` }
    );
    const firstResult = result.current;

    rerender((serieName: string) => `druhý ${serieName}`);

    expect(result.current).toBe(firstResult);
  });

  it('should call the callback of the latest render', () => {
    const { result, rerender } = renderHookWithProviders(
      (callback: Handler) => useStableCallback(callback),
      { initialProps: (serieName: string) => `první ${serieName}` }
    );

    rerender((serieName: string) => `druhý ${serieName}`);

    expect(result.current('C1')).toBe('druhý C1');
  });
});
