import { useSyncExternalStore } from 'react';
import { readJson, writeJson } from './storage';

// When the copy on screen was saved, or null while the network answers.
let since: number | null = null;
const subs = new Set<() => void>();
export function setOfflineSince(t: number | null) {
  if (t === since) return;
  since = t;
  subs.forEach((f) => f());
}
export const useOfflineSince = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => since);

/** Loads, keeping a copy on the phone; when loading fails the copy is returned and the app says it is old. */
export async function offline<T>(key: string, load: () => Promise<T>, asSaved: (v: T) => T = (v) => v): Promise<T> {
  try {
    const v = await load();
    setTimeout(() => {
      if (JSON.stringify(v).length < 600_000) void writeJson(key, { t: Date.now(), v });
    }, 900);
    return v;
  } catch (e) {
    const rec = await readJson<{ t: number; v: T }>(key);
    if (!rec) throw e;
    setOfflineSince(rec.t);
    return asSaved(rec.v);
  }
}
