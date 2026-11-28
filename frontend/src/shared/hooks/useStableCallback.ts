import { useCallback, useLayoutEffect, useRef } from 'react';

// A table keeps its cells, their focus and its column widths only while its
// `columns` stay the same array. Columns that call a handler of a parent
// which is a new function on every render depend on this one function
// instead; it always calls the handler of the latest render.
export function useStableCallback<Args extends Array<unknown>, Result>(
  callback: (...args: Args) => Result
): (...args: Args) => Result {
  const latestCallback = useRef(callback);

  useLayoutEffect(() => {
    latestCallback.current = callback;
  });

  return useCallback((...args: Args) => latestCallback.current(...args), []);
}
