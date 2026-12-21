import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> = { data: T | null; error: string | null; loading: boolean; reload: () => void };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], opts?: { pollMs?: number }): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const alive = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const run = (first: boolean) => {
      if (first) setLoading(true);
      fnRef.current()
        .then((d) => {
          if (!alive.current) return;
          setData(d);
          setError(null);
        })
        .catch((e) => alive.current && setError(e?.message ?? 'Something went wrong'))
        .finally(() => alive.current && setLoading(false));
    };
    run(true);
    if (opts?.pollMs) timer = setInterval(() => run(false), opts.pollMs);
    return () => {
      alive.current = false;
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, opts?.pollMs]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}
