import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getJson } from './http';
import { readJson, writeJson } from './storage';

/**
 * Player photos from Wikipedia / Wikimedia Commons (free licences).
 * ESPN has headshots for basketball and F1 but almost none for footballers.
 * A photo is only accepted when the article is about that sport and, if we know the age, the birth year matches:
 * showing initials is better than showing the wrong person.
 */
export type PhotoSport = 'football' | 'basketball' | 'f1' | 'motogp' | 'tennis';
type Want = { name: string; sport: PhotoSport; born?: number };

export const WIKI_UA = 'Scored/1.0 (https://github.com/electrafrag/Scored)';
const API = 'https://en.wikipedia.org/w/api.php';
const KEY = 'photos:v1';
const HIT = 30 * 86400000;
const MISS = 5 * 86400000;
const ABOUT: Record<PhotoSport, RegExp> = {
  football: /\b(footballer|football player|soccer player)\b/i,
  basketball: /\bbasketball\b/i,
  f1: /(racing driver|formula one|formula 1)/i,
  motogp: /(motorcycle (road )?racer|motorcycle rider|grand prix (motorcycle )?racer)/i,
  tennis: /tennis player/i,
};
const OTHER_FOOTBALL = /(american football|gridiron|australian rules|gaelic|canadian football|rugby)/i;
const HINT: Record<PhotoSport, string> = { football: 'footballer', basketball: 'basketball player', f1: 'racing driver', motogp: 'motorcycle racer', tennis: 'tennis player' };

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[øØ]/g, 'o')
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function nameMatches(wanted: string, title: string) {
  const a = norm(wanted).split(' ');
  const b = norm(title).split(' ');
  if (a.every((t) => b.includes(t))) return true;
  return b.includes(a[a.length - 1]) && (a.length === 1 || b.some((t) => t[0] === a[0][0]));
}

function accept(page: any, w: Want, checkName: boolean): string | null {
  const src: string | undefined = page?.thumbnail?.source;
  if (!src || page.missing) return null;
  const about: string = page.description ?? '';
  if (!ABOUT[w.sport].test(about) || (w.sport === 'football' && OTHER_FOOTBALL.test(about))) return null;
  const born = Number(about.match(/born (\d{4})/)?.[1]);
  if (born && w.born && Math.abs(born - w.born) > 1) return null;
  if (checkName && !nameMatches(w.name, page.title)) return null;
  return src;
}

const cache = new Map<string, { u: string | null; t: number }>();
const subs = new Map<string, Set<() => void>>();
const pending = new Map<string, Want>();
const busy = new Set<string>();
const searches: [string, Want][] = [];
let active = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let saving: ReturnType<typeof setTimeout> | null = null;

const ready: Promise<void> = readJson<Record<string, { u: string | null; t: number }>>(KEY).then((saved) => {
  for (const [k, v] of Object.entries(saved ?? {})) cache.set(k, v);
  subs.forEach((set) => set.forEach((f) => f()));
});

function settle(key: string, url: string | null) {
  cache.set(key, { u: url, t: Date.now() });
  busy.delete(key);
  subs.get(key)?.forEach((f) => f());
  if (!saving)
    saving = setTimeout(() => {
      saving = null;
      void writeJson(KEY, Object.fromEntries([...cache].slice(-1500)));
    }, 1500);
}

function wiki(params: Record<string, string>) {
  const all = { action: 'query', format: 'json', formatversion: '2', prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '330', pilimit: '50', ...params };
  const qs = Object.entries(all).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return getJson(`${API}?${qs}`, { headers: { 'Api-User-Agent': WIKI_UA, 'User-Agent': WIKI_UA } });
}

/** Names that are exactly an article title resolve 40 at a time. */
async function flush() {
  timer = null;
  while (pending.size) {
    const batch = [...pending].slice(0, 40);
    batch.forEach(([k]) => {
      pending.delete(k);
      busy.add(k);
    });
    try {
      const q = (await wiki({ redirects: '1', titles: batch.map(([, w]) => w.name).join('|') }))?.query ?? {};
      const fixed = new Map<string, string>((q.normalized ?? []).map((n: any) => [n.from, n.to]));
      const moved = new Map<string, string>((q.redirects ?? []).map((n: any) => [n.from, n.to]));
      const pages = new Map<string, any>((q.pages ?? []).map((p: any) => [p.title, p]));
      for (const [k, w] of batch) {
        const title = fixed.get(w.name) ?? w.name;
        const url = accept(pages.get(moved.get(title) ?? title), w, false);
        if (url) settle(k, url);
        else searches.push([k, w]);
      }
    } catch {
      batch.forEach(([k]) => busy.delete(k)); // offline: try again next time
    }
  }
  drain();
}

/** The rest (ambiguous or differently spelled names) are searched two at a time. */
function drain() {
  while (active < 2 && searches.length) {
    const [key, w] = searches.shift()!;
    active++;
    wiki({ generator: 'search', gsrsearch: `${w.name} ${HINT[w.sport]}`, gsrlimit: '5' })
      .then((j) => {
        const pages: any[] = (j?.query?.pages ?? []).sort((a: any, b: any) => a.index - b.index);
        settle(key, pages.map((p) => accept(p, w, true)).find(Boolean) ?? null);
      })
      .catch(() => busy.delete(key))
      .finally(() => {
        active--;
        drain();
      });
  }
}

function want(key: string, w: Want) {
  void ready.then(() => {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.t < (hit.u ? HIT : MISS)) return;
    if (busy.has(key) || pending.has(key)) return;
    pending.set(key, w);
    if (!timer) timer = setTimeout(() => void flush(), 150);
  });
}

/** Returns a photo URL once one has been found, otherwise null. Pass no name to skip the lookup. */
export function usePlayerPhoto(name: string | null | undefined, sport: PhotoSport = 'football', age?: number | null): string | null {
  const key = name ? `${sport}:${norm(name)}` : '';
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!key) return () => {};
      let set = subs.get(key);
      if (!set) subs.set(key, (set = new Set()));
      set.add(cb);
      return () => {
        set!.delete(cb);
      };
    },
    [key],
  );
  const url = useSyncExternalStore(subscribe, () => (key ? cache.get(key)?.u ?? null : null));
  useEffect(() => {
    if (name && key) want(key, { name, sport, born: age ? new Date().getFullYear() - age : undefined });
  }, [key, name, sport, age]);
  return url;
}

export async function clearPhotoCache() {
  cache.clear();
  await writeJson(KEY, {});
}
