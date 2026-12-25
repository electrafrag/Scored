import { useEffect, useState } from 'react';

/** Counts from 0 to `steps`, one step every `ms`, to build a heavy screen a piece at a time. */
export function useStaged(steps: number, ms = 120) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= steps) return;
    const t = setTimeout(() => setN(n + 1), ms);
    return () => clearTimeout(t);
  }, [n, steps, ms]);
  return n;
}
