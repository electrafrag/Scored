// Offline checks of the data layer. Run: npx esbuild scripts/unit.mts --bundle --platform=node --format=esm \
//   --alias:@=./src --alias:react=./scripts/stubs/react.js --alias:@react-native-async-storage/async-storage=./scripts/stubs/storage.js --outfile=/tmp/unit.mjs && node /tmp/unit.mjs
import assert from 'node:assert/strict';
import { share } from '../src/data/share';
import { getJson, HttpError } from '../src/data/http';
import { cached } from '../src/data/cache';
import { keep, kept, forget, prime } from '../src/data/kept';
import { newsFor } from '../src/data/espn';
import { makeBackup, readBackup } from '../src/state/presets';
import { attempts, pulse, readAttempt, shotXg } from '../src/data/shots';
import { averages, heat, COLS, readTouch, ROWS, type Touch } from '../src/data/touches';
import { predictXI, type Past } from '../src/data/expectedXI';
import { isDue, resultOf } from '../src/data/predict';
import { BAR, camera, fly, POST, WALL, type Kind } from '../src/data/ballFlight';
import { daily, judge, pool, rushPool } from '../src/data/scorium';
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
const arg: any = { id: 1, name: 'Argentina', short: 'ARG' };
const fra: any = { id: 2, name: 'France', short: 'FRA' };
await test('commentary sentences are read as shots, with side, result and place', () => {
  const read = (t: string, m = "23'") => readAttempt(m, t, arg, fra);
  const goal = read('Goal!  Argentina 1, France 0. Lionel Messi (Argentina) converts the penalty with a left footed shot to the bottom right corner.');
  assert.deepEqual([goal?.side, goal?.player, goal?.result, goal?.place], ['home', 'Lionel Messi', 'goal', { x: 1, y: 'low' }]);
  assert.match(goal!.how, /^Penalty/);
  const saved = read('Attempt saved. Randal Kolo Muani (France) right footed shot from the centre of the box is saved in the top left corner. Assisted by Ibrahima Konaté.');
  assert.deepEqual([saved?.side, saved?.result, saved?.place, saved?.how], ['away', 'saved', { x: -1, y: 'high' }, 'Right foot, from the centre of the box']);
  const wide = read('Attempt missed. Julián Álvarez (Argentina) header from the centre of the box misses to the right. Assisted by Ángel Di María with a cross to the left.');
  assert.deepEqual([wide?.result, wide?.place], ['missed', { x: 1, y: 'mid' }]);
  assert.equal(read('Attempt blocked. Adrien Rabiot (France) left footed shot from outside the box is blocked.')?.place, null);
  assert.equal(read('Kylian Mbappé (France) hits the left post with a right footed shot from the centre of the box.')?.result, 'woodwork');
  const koln: any = { id: 3, name: '1. FC Köln' };
  const dotted = readAttempt("12'", 'Goal!  Argentina 1, 1. FC Köln 1. Jerry St. Juste (1. FC Köln) header from very close range to the top left corner.', arg, koln);
  assert.deepEqual([dotted?.player, dotted?.side, dotted?.result], ['Jerry St. Juste', 'away', 'goal']);
  for (const t of ['Foul by Cristian Romero (Argentina).', 'Corner,  France. Conceded by Nahuel Molina.', 'Attempt saved. A Player (Brazil) right footed shot.', 'First Half begins.', '']) assert.equal(read(t), null);
  assert.equal(readAttempt('', 'Attempt blocked. A B (France) shot is blocked.', arg, fra), null);
});
await test('match pulse: counts by side and five minutes; thin commentary draws nothing', () => {
  const c = (minute: string, text: string) => ({ minute, text });
  const items = [c("2'", 'Corner,  France. Conceded by X.'), c("3'", 'Offside, France. A tries a through ball.'), c("44'", 'Attempt blocked. A B (Argentina) shot is blocked.'), c("45'+3'", 'Corner,  Argentina. Conceded by Y.'), c("90'+4'", 'Corner,  Argentina. Conceded by Y.'), c("60'", 'A B (France) wins a free kick on the left wing.'), c("61'", 'A B (France) wins a free kick in the defensive half.')];
  const bins = pulse(items, arg, fra);
  assert.equal(bins.length, 18);
  assert.deepEqual(bins[0], { home: 0, away: 2.5 });
  assert.deepEqual(bins[8], { home: 3.5, away: 0 });
  assert.deepEqual(bins[17], { home: 1.5, away: 0 });
  assert.deepEqual(bins[11], { home: 0, away: 1 });
  assert.deepEqual(pulse(items.slice(0, 3), arg, fra), []);
  assert.equal(attempts(items, arg, fra).length, 1);
});
await test('every kick ends where it should, on both sides', () => {
  const notes: string[] = [];
  for (const side of [1, -1] as const)
    for (const kind of ['halfway', 'curl', 'drive', 'deflect', 'scuff', 'wall', 'save', 'bar'] as Kind[]) {
      const f = fly(kind, side);
      const cross = f.samples.find((s) => s.z <= 0);
      const inside = !!cross && Math.abs(cross.x) < POST && cross.y < BAR;
      const wall = f.samples.find((s) => s.z <= 20 - WALL);
      if (side === 1) notes.push(`${kind} ${f.hit.toFixed(2)}s`);
      assert.equal(inside, f.goal, `${kind} ${side} ${JSON.stringify(cross)}`);
      assert.ok(f.hit > 0.3 && f.hit < 3.6, `${kind} time ${f.hit}`);
      if (kind === 'curl') assert.ok(wall!.y > 2.3, `curl passes the wall at ${wall!.y}`);
      if (kind === 'halfway' || kind === 'curl') assert.ok(cross!.y > 1.8 && Math.abs(cross!.x) > 2.8, `${kind} corner`);
      const see = camera(kind === 'halfway' ? { near: 70, far: 18, spot: 520, line: 230, dist: 50, tall: 1.13 } : { near: 67.6, far: 37.2, spot: 472, line: 330, dist: 20, tall: 1.08 });
      const high = Math.min(...f.samples.map((s) => see(s).y));
      assert.ok(high > 12, `${kind} leaves the picture: ${high.toFixed(0)}`);
      assert.ok(f.samples.every((s) => s.y > 0.1 && Number.isFinite(s.x + s.y + s.z)));
    }
  return notes.join(', ');
});
await test('Scorium: every written answer is accepted, points rise with rarity, the daily is the same for everyone', () => {
  const written = pool('normal', true).filter((q) => /^(career|list|squad)\d/.test(q.id!));
  assert.ok(written.length >= 95);
  for (const q of written) {
    assert.ok(q.answers.length >= 2, q.q);
    assert.equal(new Set(q.answers.map((a) => a.name)).size, q.answers.length, q.q);
    q.answers.forEach((a, i) => {
      for (const k of a.keys) { const v = judge(q, k); assert.ok(v.kind === 'goal' && v.answer === a, `${q.q}: ${k}`); }
      assert.ok(a.points >= 1 && a.points <= 100 && (!i || i < 3 || a.points > q.answers[i - 3].points), `${q.q}: ${a.name} ${a.points}`);
    });
  }
  const ids = () => daily('2027-02-01normal', 7, pool('normal', true)).map((q) => q.id);
  assert.deepEqual(ids(), ids());
  assert.equal(new Set(ids()).size, 7);
  assert.ok(rushPool('normal', true).every((q) => q.answers.length >= 10));
});
await test('Scorium: near names that are different answers are refused, real slips still count', () => {
  const ask = (names: string[]) => pool('normal', true).filter((q) => names.some((n) => q.answers.some((a) => a.name === n)) && !q.answers.some((a) => a.name === names[2]));
  const right = (typed: string, name: string) => ask([name, name, typed]).some((q) => { const v = judge(q, typed); return v.kind === 'goal' && v.answer.name === name; });
  for (const [typed, name] of [['Manchester City', 'Manchester United'], ['North Korea', 'South Korea'], ['Gambia', 'Zambia'], ['Iceland', 'Northern Ireland'], ['Iceland', 'Republic of Ireland'], ['Atlanta', 'Atalanta'], ['Weverton', 'Everton'], ['Internacional', 'Inter Milan'], ['Austria', 'Australia']])
    assert.ok(!right(typed, name), `${typed} taken as ${name}`);
  assert.ok(right('Manchestr United', 'Manchester United'), 'a typing slip');
});
await test('a prediction is only void when the match is really off', () => {
  const m = (off: string | undefined, status: string, h?: number, a?: number) => ({ off, status, homeScore: h ?? null, awayScore: a ?? null }) as any;
  assert.equal(resultOf(m('Delayed', 'live', 0, 0)), null);
  assert.equal(resultOf(m('Susp.', 'live', 1, 0)), null);
  for (const off of ['Postp.', 'Canc.', 'Aband.']) assert.equal(resultOf(m(off, 'finished', 0, 0)), 'void');
  assert.deepEqual(resultOf(m(undefined, 'finished', 2, 1)), { h: 2, a: 1 });
  const now = 1e12, day = 86400000;
  assert.equal(isDue(now - day, undefined, now), true);
  assert.equal(isDue(now - day, 'void', now), true);
  assert.equal(isDue(now - 40 * day, 'void', now), false);
  assert.equal(isDue(now - day, { h: 1, a: 0 }, now), false);
  assert.equal(isDue(now + day, undefined, now), false);
});
await test('xG falls with distance and angle, and headers are harder', () => {
  const near = shotXg(94, 50, false, false), edge = shotXg(83, 50, false, false), far = shotXg(70, 50, false, false);
  assert.ok(near > edge && edge > far && far > 0 && near < 1);
  assert.ok(shotXg(94, 25, false, false) < near && shotXg(94, 50, true, false) < near);
  assert.ok(Math.abs(shotXg(90, 30, false, false) - shotXg(90, 70, false, false)) < 1e-9);
  assert.equal(shotXg(88.5, 50, false, true), 0.78);
  return [near, edge, far].map((n) => n.toFixed(2)).join(' ');
});
await test('touches are read, mapped the right way up and averaged', () => {
  const play = (type: string, team: string, x?: number) => ({ type: { text: type }, team: { $ref: `http://x/teams/${team}?lang=en` }, participants: [{ athlete: { $ref: 'http://x/athletes/77?lang=en' } }], fieldPositionX: x, fieldPositionY: 90 });
  assert.deepEqual(readTouch(play('Pass', '5', 80), '5'), [0, '77', 80, 90]);
  assert.equal(readTouch(play('Pass', '6', 80), '5')![0], 1);
  assert.equal(readTouch(play('Foul', '5', 80), '5'), null);
  assert.equal(readTouch(play('Pass', '5'), '5'), null);
  const list: Touch[] = Array.from({ length: 12 }, () => [0, '77', 80, 90]);
  const g = heat(list);
  const top = g.indexOf(1);
  assert.equal(g.length, COLS * ROWS);
  assert.ok(top % COLS > COLS * 0.7 && Math.floor(top / COLS) < ROWS * 0.2, 'left wing near the top, attack to the right');
  assert.ok(heat([]).every((v) => v === 0));
  assert.deepEqual(averages(list).map((s) => [s.id, s.x, s.y, s.n]), [['77', 80, 90, 12]]);
  assert.equal(averages(list.slice(0, 5)).length, 0);
});
await test('expected XI: regulars in, missing players out, a keeper only in goal', () => {
  const spots = ['G', 'RB', 'CD-R', 'CD-L', 'LB', 'RM', 'CM-R', 'CM-L', 'LM', 'CF-R', 'CF-L'];
  const game = (swap: Record<number, string> = {}): Past => ({ slug: 'eng.1', sentOff: [], lineup: { formation: '4-4-2', players: spots.map((pos, i) => ({ id: swap[i] ?? `p${i}`, name: swap[i] ?? `p${i}`, pos, starter: true })) } }) as any;
  const past = [game({ 9: 'new' }), game(), game(), game({ 0: 'second keeper' })];
  const ids = (out?: string[]) => predictXI(past, 'eng.1', new Set(out))!.lineup.players.map((p) => p.id);
  assert.equal(new Set(ids()).size, 11);
  assert.equal(ids()[0], 'p0');
  assert.equal(ids()[1], 'p1');
  assert.equal(ids(['p0'])[0], 'second keeper');
  assert.ok(!ids(['new']).includes('new') && ids(['new']).includes('p9'));
  assert.equal(predictXI(past.slice(0, 1), 'eng.1'), null);
});
console.log(`${passed} passed`);
