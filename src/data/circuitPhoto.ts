import { getJson } from './http';
import { WIKI_UA } from './photos';

export type Photo = { url: string; credit: string };
const found = new Map<string, Promise<Photo | null>>();
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// words every track name shares say nothing about which track a picture shows
const EVERY = new Set(['circuit', 'international', 'grand', 'prix', 'raceway', 'autodrome', 'autodromo', 'ring', 'park', 'street', 'motor', 'speedway', 'city', 'circuito', 'de', 'di', 'the', 'of']);

/** A photograph of the track from Wikimedia Commons, only when its title names the track. */
export function circuitPhoto(name: string): Promise<Photo | null> {
  let run = found.get(name);
  if (run) return run;
  const words = plain(name).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !EVERY.has(w));
  const qs = `action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=${encodeURIComponent(`${name} filetype:bitmap`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1000`;
  run = getJson(`https://commons.wikimedia.org/w/api.php?${qs}`, { headers: { 'Api-User-Agent': WIKI_UA, 'User-Agent': WIKI_UA } }).then((r) => {
    const pages: any[] = (r?.query?.pages ?? []).sort((a: any, b: any) => a.index - b.index);
    const fits = pages.filter((p) => {
      const i = p.imageinfo?.[0];
      const title = plain(p.title);
      // wide jpg photographs; maps and diagrams are usually png or svg
      return i && /\.jpe?g$/i.test(title) && i.width > i.height * 1.2 && words.some((w) => title.includes(w)) && !/map|layout|diagram|logo|poster|ticket/.test(title);
    });
    const best = fits.find((p) => /aerial|panorama|overview|grandstand|circuit|track/i.test(p.title)) ?? fits[0];
    const i = best?.imageinfo?.[0];
    if (!i) return null;
    const meta = i.extmetadata ?? {};
    const artist = String(meta.Artist?.value ?? '').replace(/<[^>]*>/g, '').trim();
    return { url: i.thumburl ?? i.url, credit: [artist.slice(0, 60), meta.LicenseShortName?.value, 'Wikimedia Commons'].filter(Boolean).join(', ') };
  });
  found.set(name, run);
  run.catch(() => found.delete(name));
  return run;
}
