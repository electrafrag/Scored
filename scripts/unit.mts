// Offline checks of the data layer. Run: npx esbuild scripts/unit.mts --bundle --platform=node --format=esm \
//   --alias:@=./src --alias:react=./scripts/stubs/react.js --alias:@react-native-async-storage/async-storage=./scripts/stubs/storage.js --outfile=/tmp/unit.mjs && node /tmp/unit.mjs
import assert from 'node:assert/strict';
import { share } from '../src/data/share';
import { getJson, HttpError } from '../src/data/http';
import { cached } from '../src/data/cache';
import { keep, kept, forget, prime } from '../src/data/kept';
import { newsFor } from '../src/data/espn';
import { makeBackup, readBackup } from '../src/state/presets';
import { orderSports } from '../src/state/useSports';

let passed = 0;
async function test(name: string, fn: () => unknown) {
  try {
    const note = await fn();
    passed++;
    console.log('ok  ', name, note ?? '');
  } catch (e: any) {
    console.log('FAIL', name, e?.message);
    process.exitCode = 1;
  }
}
let calls: string[] = [];
const serve = (fn: (url: string, n: number) => unknown) => {
  calls = [];
  globalThis.fetch = (async (url: string) => {
    calls.push(url);
    await new Promise((r) => setTimeout(r, 5));
    const body = fn(url, calls.length);
    if (body instanceof Error) throw body;
    if (typeof body === 'number') return { ok: false, status: body };
    return { ok: true, status: 200, json: async () => body };
  }) as any;
};
const match = (i: number, score = 0) => ({ id: `m${i}`, home: { name: `H${i}`, score }, away: { name: `A${i}`, score: 0 }, status: 'live' });
const changed = (a: unknown[], b: unknown[]) => b.filter((x) => !a.includes(x)).length;

await test('40 live matches, one goal: only one object changes', () => {
  const a = Array.from({ length: 40 }, (_, i) => match(i));
  const b = Array.from({ length: 40 }, (_, i) => match(i, i === 7 ? 1 : 0));
  const out = share<typeof a>(a, b);
  assert.equal(changed(a, out), 1);
  assert.equal(out[7].home.score, 1);
  assert.equal(out[7].away, a[7].away);
  return `(rows to redraw: ${changed(a, b)} before, ${changed(a, out)} after)`;
});
await test('nothing changed: the whole answer is the same object', () => {
  const a = [match(1), match(2)];
  assert.equal(share(a, [match(1), match(2)]), a);
});
await test('a match moving up the list is still recognised; removals and additions apply', () => {
  const a = [match(1), match(2), match(3)];
  const out = share<typeof a>(a, [match(3), match(1), match(4)]);
  assert.notEqual(out, a);
  assert.deepEqual(out.map((m) => m.id), ['m3', 'm1', 'm4']);
  assert.equal(out[0], a[2]);
  assert.equal(out[1], a[0]);
  assert.equal(share<typeof a>(a, [match(1)]).length, 1);
});
await test('8 identical requests at once download once', async () => {
  serve(() => ({ n: 1 }));
  await Promise.all(Array.from({ length: 8 }, () => getJson('https://x/a')));
  assert.equal(calls.length, 1);
  return `(8 requests, ${calls.length} download)`;
});
await test('a server error is retried once', async () => {
  serve((_u, n) => (n === 1 ? 503 : { ok: 1 }));
  assert.deepEqual(await getJson('https://x/b'), { ok: 1 });
  assert.equal(calls.length, 2);
});
await test('a dropped connection is retried once, then reported', async () => {
  serve(() => new TypeError('Network request failed'));
  await assert.rejects(getJson('https://x/c'), (e: any) => e instanceof HttpError && /No connection/.test(e.message));
  assert.equal(calls.length, 2);
});
await test('a 404 or 429 is not retried', async () => {
  for (const code of [404, 429]) {
    serve(() => code);
    await assert.rejects(getJson(`https://x/${code}`), (e: any) => e.status === code);
    assert.equal(calls.length, 1);
  }
});
await test('cache: fresh copy costs no request; a failed refresh returns the old copy', async () => {
  let n = 0;
  const load = async () => ++n;
  assert.equal(await cached('espn:t', 60_000, load), 1);
  assert.equal(await cached('espn:t', 60_000, load), 1);
  assert.equal(await cached('espn:t', 0, async () => { throw new Error('down'); }), 1);
  assert.equal(n, 1);
});
await test('screen memory keeps the last 60, prefetch loads once, clear empties it', async () => {
  for (let i = 0; i < 70; i++) keep(`k${i}`, i);
  assert.equal(kept('k0'), undefined);
  assert.equal(kept('k69')?.v, 69);
  let n = 0;
  const load = async () => ++n;
  prime('match:1', load);
  prime('match:1', load);
  await new Promise((r) => setTimeout(r, 5));
  prime('match:1', load);
  assert.equal(n, 1);
  forget();
  assert.equal(kept('match:1'), undefined);
});
await test('news: repeated addresses and headlines appear once, newest first, at most 120', async () => {
  serve((url) => ({
    articles: [
      { headline: 'Same story', links: { web: { href: 'https://n/same' } }, published: '2026-12-01T00:00:00Z' },
      { headline: 'SAME STORY', links: { web: { href: `https://n/other?${url}` } } },
      { headline: '', links: { web: { href: 'https://n/untitled' } } },
      { headline: 'No link' },
      ...Array.from({ length: 30 }, (_, i) => ({ headline: `${url} ${i}`, links: { web: { href: `${url}#${i}` } }, published: new Date(Date.UTC(2026, 11, 2, 0, i)).toISOString() })),
    ],
  }));
  const list = await newsFor('football', true);
  assert.equal(list.length, 120);
  assert.equal(new Set(list.map((a) => a.url)).size, 120);
  assert.equal(list.filter((a) => a.title.toLowerCase() === 'same story').length <= 1, true);
  assert.ok(list.every((a, i) => !i || list[i - 1].published >= a.published));
});
await test('backup carries the new preferences and rejects bad ones', () => {
  const state: any = { surface: {}, motion: {}, presets: [], favTeams: [], favPlayers: [], favLeagues: [], alerts: {}, name: '', haptics: 'light', refresh: 'saver', sports: ['tennis', 'football'], startTab: 'news', accent: '#112233', density: 'compact', apiKey: 'SECRET' };
  const text = makeBackup(state);
  assert.ok(!text.includes('SECRET'));
  const back = readBackup(text);
  assert.deepEqual([back.haptics, back.refresh, back.sports, back.startTab, back.accent, back.density], ['light', 'saver', ['tennis', 'football'], 'news', '#112233', 'compact']);
  const bad = readBackup(JSON.stringify({ app: 'scored', look: { accent: 'red', density: 'huge' }, prefs: { haptics: 'max', refresh: 1, startTab: 'x', sports: ['golf'] } }));
  assert.deepEqual([bad.haptics, bad.refresh, bad.startTab, bad.accent, bad.density, bad.sports], [undefined, undefined, undefined, undefined, undefined, []]);
});
await test('preferred sports set the order; none chosen shows all', () => {
  assert.deepEqual(orderSports(['tennis', 'f1']).map((s) => s.id), ['tennis', 'f1']);
  assert.equal(orderSports([]).length, 5);
});
console.log(`${passed} passed`);
