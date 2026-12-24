import { AsyncStorage } from './storage';

/** Memory + disk cache shared by the data layer. Keys start with `espn:` so "Clear cache" removes them. */
type Rec<T> = { t: number; v: T };
const mem = new Map<string, Rec<any>>();
const inflight = new Map<string, Promise<any>>();
// roster/gamelog payloads are large; only persist what is small enough to be worth it
const MAX_PERSIST = 400_000;

export const clearMemory = () => mem.clear();

/** The last saved copy, however old, for showing something while a refresh runs. */
export async function peek<T>(key: string): Promise<T | null> {
  const hit = mem.get(key);
  if (hit) return hit.v;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const rec = JSON.parse(raw) as Rec<T>;
    mem.set(key, rec);
    return rec.v;
  } catch {
    return null;
  }
}

/**
 * Returns the cached value while it is younger than `ttl`, otherwise loads it.
 * Callers asking for the same key at once share one load. A failed load falls back to the old copy.
 */
export async function cached<T>(key: string, ttl: number, load: () => Promise<T>, force = false): Promise<T> {
  await peek(key);
  const old: Rec<T> | undefined = mem.get(key);
  if (!force && old && Date.now() - old.t < ttl) return old.v;
  let run: Promise<T> | undefined = inflight.get(key);
  if (!run) {
    run = load()
      .then((v) => {
        const rec = { t: Date.now(), v };
        mem.set(key, rec);
        const s = JSON.stringify(rec);
        if (s.length < MAX_PERSIST) AsyncStorage.setItem(key, s).catch(() => {});
        return v;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, run);
  }
  try {
    return await run;
  } catch (e) {
    if (old) return old.v;
    throw e;
  }
}
