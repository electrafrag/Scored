import { AsyncStorage } from './storage';
import { setOfflineSince } from './offline';

/** Memory + disk cache shared by the data layer. Keys start with `espn:` so "Clear cache" removes them. */
type Rec<T> = { t: number; v: T };
const mem = new Map<string, Rec<any>>();
const inflight = new Map<string, Promise<any>>();
// roster/gamelog payloads are large; only persist what is small enough to be worth it
const MAX_PERSIST = 400_000;

export const clearMemory = () => mem.clear();

const MAX_SAVED = 120;
const MAX_AGE = 30 * 24 * 3600_000;
/** Which saved entries to delete: anything older than a month, then the oldest beyond the limit. */
export function stale(entries: [string, string | null][], now = Date.now()): string[] {
  const dated = entries.map(([key, raw]) => ({ key, t: Number(/^\{"t":(\d+)/.exec(raw ?? '')?.[1] ?? 0) })).sort((a, b) => b.t - a.t);
  return dated.filter((e, i) => i >= MAX_SAVED || now - e.t > MAX_AGE).map((e) => e.key);
}
export async function prune() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('espn:'));
    const drop = stale((await AsyncStorage.multiGet(keys)) as [string, string | null][]);
    if (drop.length) await AsyncStorage.multiRemove(drop);
  } catch {}
}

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
        // turning a large answer into text takes long enough to drop frames, so do it a moment later
        setTimeout(() => {
          const s = JSON.stringify(rec);
          if (s.length < MAX_PERSIST) AsyncStorage.setItem(key, s).catch(() => {});
        }, 700);
        return v;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, run);
  }
  try {
    return await run;
  } catch (e) {
    if (old) {
      setOfflineSince(old.t); // say it is a saved copy rather than pass it off as current
      return old.v;
    }
    throw e;
  }
}
