import { useState } from 'react';

const kept = new Map<string, unknown>();

/** useState that survives the redraw a theme change causes. Lasts until the app is closed. */
export function useKept<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  const keep = (next: T) => {
    kept.set(key, next);
    set(next);
  };
  return [value, keep] as const;
}
