import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { keep, kept } from '@/data/kept';
import { share } from '@/data/share';
import { useStore } from './store';

export type AsyncState<T> = { data: T | null; error: string | null; loading: boolean; reload: () => void };

type Options<T> = {
  pollMs?: number;
  fresh?: boolean; // never show the previous selection's data under the new one
  saved?: () => Promise<T | null>; // a copy on the phone, shown until the real one arrives
  keep?: string; // remember the answer under this name and show it at once next time
};

/** How much the reader's refresh setting stretches or shrinks the live polling. */
const PACE = { fast: 0.6, normal: 1, saver: 3, off: 0 };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], opts?: Options<T>): AsyncState<T> {
  const key = JSON.stringify(deps);
  const pace = PACE[useStore((s) => s.refresh)]; // a change in Settings restarts the timer at once
  const name = opts?.keep;
  const [state, setState] = useState<{ key: string; data: T | null }>(() => ({ key, data: (kept(name)?.v as T) ?? null }));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const shownKey = useRef<string | null>(null); // which selection the data on screen belongs to
  const front = useRef(true); // whether this page is the one being looked at
  const wake = useRef<() => void>(() => {});

  // pages further back stop asking; coming back asks at once if an update is due
  useFocusEffect(
    useCallback(() => {
      front.current = true;
      wake.current();
      return () => {
        front.current = false;
      };
    }, []),
  );

  useEffect(() => {
    let current = true; // false once the selection changes, so a slow earlier answer is dropped
    let arrived = false;
    let busy = false;
    let last = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const show = (d: T) => setState((prev) => {
      // unchanged parts keep their identity, so only what moved is redrawn
      const next = share(prev.key === key ? prev.data : null, d);
      if (name) keep(name, next);
      return prev.key === key && prev.data === next ? prev : { key, data: next };
    });
    const run = (first: boolean) => {
      if (busy) return; // a slow answer must not pile up requests behind it
      busy = true;
      if (first) setLoading(true);
      fnRef.current()
        .then((d) => {
          if (!current) return;
          arrived = true;
          shownKey.current = key;
          last = Date.now();
          show(d);
          setError(null);
        })
        .catch((e) => current && setError(e?.message ?? 'Something went wrong'))
        .finally(() => {
          busy = false;
          if (current) setLoading(false);
        });
    };
    if (shownKey.current !== key) {
      const held = kept(name);
      if (held) show(held.v as T);
      else
        opts?.saved?.().then((d) => {
          if (current && !arrived && d != null) setState({ key, data: d });
        });
    }
    run(shownKey.current !== key);
    const every = (opts?.pollMs ?? 0) * pace;
    let sub: { remove: () => void } | undefined;
    if (every) {
      const due = () => {
        if (front.current && AppState.currentState === 'active' && Date.now() - last >= every - 500) run(false);
      };
      timer = setInterval(due, every);
      wake.current = due;
      sub = AppState.addEventListener('change', (s) => s === 'active' && due());
    }
    return () => {
      current = false;
      wake.current = () => {};
      sub?.remove();
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, opts?.pollMs, opts?.pollMs ? pace : 1]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  // a remembered page for the new selection counts as its own data
  const held = state.key !== key ? (kept(name)?.v as T | undefined) : undefined;
  const data = state.key === key ? state.data : held ?? (opts?.fresh ? null : state.data);
  return { data, error, loading, reload };
}
