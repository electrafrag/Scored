import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export type AsyncState<T> = { data: T | null; error: string | null; loading: boolean; reload: () => void };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], opts?: { pollMs?: number; fresh?: boolean; saved?: () => Promise<T | null> }): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(deps);
  const [dataKey, setDataKey] = useState(key);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const shownKey = useRef<string | null>(null); // which selection the data on screen belongs to

  useEffect(() => {
    let current = true; // false once the selection changes, so a slow earlier answer is dropped
    let arrived = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const run = (first: boolean) => {
      if (first) setLoading(true);
      fnRef.current()
        .then((d) => {
          if (!current) return;
          arrived = true;
          shownKey.current = key;
          // a refresh that brought nothing new keeps the old object, so nothing redraws
          setData((prev) => (!first && JSON.stringify(prev) === JSON.stringify(d) ? prev : d));
          setDataKey(key);
          setError(null);
        })
        .catch((e) => current && setError(e?.message ?? 'Something went wrong'))
        .finally(() => current && setLoading(false));
    };
    // Show the saved copy straight away; the real load replaces it.
    if (shownKey.current !== key) opts?.saved?.().then((d) => {
      if (!current || arrived || d == null) return;
      setData(d);
      setDataKey(key);
    });
    run(shownKey.current !== key);
    if (opts?.pollMs) timer = setInterval(() => AppState.currentState === 'active' && run(false), opts.pollMs);
    return () => {
      current = false;
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, opts?.pollMs]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  // `fresh`: never show the previous selection's data under the new one
  const stale = !!opts?.fresh && dataKey !== key;
  return { data: stale ? null : data, error, loading, reload };
}
