// Runs the app's data layer against the live services and prints what came back.
import { leagueMatches, loadMatchDetail, matchesFor } from '../src/data/espn';
import { espnSearch, featuredPlayers, leagueLeaders, leagueTable, playerPage, popularTeams, teamPage } from '../src/data/espnStats';
import { driverStandings, f1Headshots } from '../src/data/f1';
import { leagueDirectory, TOP_FOOTBALL } from '../src/data/leagues';
import { groupMatches } from '../src/data/order';
import { usePlayerPhoto } from '../src/data/photos';

async function run(name: string, fn: () => Promise<unknown>) {
  const t = Date.now();
  try {
    const v = await fn();
    console.log('OK  ', name, `${Date.now() - t}ms`, typeof v === 'string' ? v : JSON.stringify(v));
  } catch (e: any) {
    console.log('FAIL', name, String(e?.stack ?? e).split('\n').slice(0, 4).join(' | '));
  }
}
const day = (n: number) => new Date(Date.now() + n * 86400000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await run('directory', async () => {
    const d = await leagueDirectory();
    const top = TOP_FOOTBALL.filter((s) => !d.some((l) => l.slug === s));
    return { n: d.length, withLogo: d.filter((l) => l.logo).length, missingTop: top, eng: d.find((l) => l.slug === 'eng.1'), fa: d.find((l) => l.slug === 'eng.fa') };
  });
  let finished = '';
  let finishedFeed = '';
  for (const off of [-3, 0, 3]) {
    await run(`football day ${off}`, async () => {
      const list = await matchesFor('football', day(off));
      const groups = groupMatches(list, ['gre.1'], []);
      const f = list.find((m) => m.status === 'finished' && m.leagueSlug === 'eng.1') ?? list.find((m) => m.status === 'finished' && m.leagueSlug !== 'all');
      if (f && !finished) {
        finished = f.id;
        finishedFeed = f.feed;
      }
      return { n: list.length, noLogo: list.filter((m) => !m.home.logo).length, unknown: list.filter((m) => m.leagueSlug === 'all').length, off: list.filter((m) => m.off).length, odds: list.filter((m) => m.odds).length, groups: groups.map((g) => `${g.title}:${g.items.length}`) };
    });
  }
  let nbaId = '';
  for (const off of [-3, 0]) {
    await run(`basketball day ${off}`, async () => {
      const list = await matchesFor('basketball', day(off));
      nbaId ||= list.find((m) => m.status === 'finished' && m.leagueSlug === 'nba')?.id ?? '';
      return { n: list.length, groups: groupMatches(list, [], []).map((g) => `${g.title}:${g.items.length}`), sample: list[0] && { h: list[0].home.name, logo: list[0].home.logo, feed: list[0].feed } };
    });
  }
  await run('football detail', async () => {
    const d = await loadMatchDetail(finished, finishedFeed);
    return { feed: finishedFeed, m: `${d.match.home.name} ${d.match.homeScore}-${d.match.awayScore} ${d.match.away.name}`, league: d.match.league, venue: d.match.venue, status: d.match.status, events: d.events.length, ev: d.events[0], stats: d.stats.length, xi: d.homeLineup?.players.filter((p) => p.starter).length, formation: d.homeLineup?.formation, p: d.homeLineup?.players[0], odds: d.odds };
  });
  await run('football detail via all', async () => {
    const d = await loadMatchDetail(finished, 'soccer/all');
    return { league: d.match.league, slug: d.match.leagueSlug, events: d.events.length, stats: d.stats.length };
  });
  let nbaPlayer = '';
  await run('nba detail', async () => {
    const d = await loadMatchDetail(nbaId, 'basketball/nba');
    nbaPlayer = d.box?.home.find((p) => p.starter)?.id ?? '';
    return { m: `${d.match.home.name} ${d.match.homeScore}-${d.match.awayScore} ${d.match.away.name}`, periods: d.match.periods?.length, box: [d.box?.home.length, d.box?.away.length], p: d.box?.home[0], stats: d.stats.length };
  });
  for (const [slug, id] of [['all', '86'], ['eng.fa', '364']]) {
    await run(`team ${slug} ${id}`, async () => {
      const t = await teamPage(slug, id);
      return { name: t.name, league: t.league, record: t.record, standing: t.standing, venue: t.venue, coach: t.coach, squad: t.squad.length, pos: [...new Set(t.squad.map((p) => p.pos))], injured: t.squad.filter((p) => p.injury).length, done: t.fixtures.filter((f) => f.done).length, next: t.fixtures.filter((f) => !f.done).length, comps: [...new Set(t.fixtures.map((f) => `${f.league}/${f.leagueSlug}`))] };
    });
  }
  await run('player football', async () => {
    const p = await playerPage('253989');
    return { name: p.name, team: p.team, age: p.age, photo: p.photo, splits: p.splits.map((s) => `${s.label}:${s.stats.length}`), games: p.games.length, labels: p.gameLabels.map((g) => g.name), g: p.games[0], history: p.history.length };
  });
  await run('player basketball', async () => {
    const p = await playerPage(nbaPlayer, 'basketball', 'nba');
    return { id: nbaPlayer, name: p.name, team: p.team, photo: p.photo, splits: p.splits.map((s) => `${s.label}:${s.stats.length}`), stat: p.splits[0]?.stats.slice(0, 2), games: p.games.length, g: p.games[0], history: p.history.length };
  });
  for (const q of ['haaland', 'lebron', 'real madrid']) {
    await run(`search ${q}`, async () => (await espnSearch(q)).slice(0, 6).map((h) => `${h.kind}/${h.sport}/${h.id}/${h.name}/${h.league ?? ''}/${h.logo ? 'img' : '-'}`));
  }
  for (const s of ['football', 'basketball'] as const) {
    await run(`featured ${s}`, async () => (await featuredPlayers(s)).map((h) => `${h.name}/${h.id}/${h.logo ? 'img' : '-'}`));
  }
  await run('popular teams', async () => (await popularTeams()).length);
  await run('table', async () => (await leagueTable('eng.1')).groups[0].rows.slice(0, 4).map((r) => `${r.name}|${r.short}`));
  await run('leaders', async () => (await leagueLeaders('eng.1')).goals.slice(0, 3));
  for (const [slug, which] of [['eng.1', 'fixtures'], ['eng.1', 'results'], ['eng.fa', 'fixtures'], ['uefa.champions', 'results']] as const) {
    await run(`league ${slug} ${which}`, async () => {
      const l = await leagueMatches(slug, slug, which);
      return { n: l.length, first: l[0] && `${new Date(l[0].kickoff).toISOString()} ${l[0].home.name} v ${l[0].away.name} ${l[0].league}` };
    });
  }

  // photos: the hook queues lookups, so ask, wait, and ask again
  const squad = (await teamPage('all', '86').catch(() => ({ squad: [] as { name: string; age: number | null }[] }))).squad;
  const drivers = (await driverStandings().catch(() => ({ rows: [] as { name: string; wiki?: string }[] }))).rows;
  const heads = await f1Headshots().catch(() => null);
  const ask = () => ({
    football: squad.map((p) => [p.name, usePlayerPhoto(p.name, 'football', p.age)] as const),
    f1: drivers.map((d) => [d.name, usePlayerPhoto(d.wiki ?? d.name, 'f1')] as const),
    other: ['Ederson', 'Rodri', 'Vitinha', 'Alisson', 'Son Heung-min', 'Bukayo Saka'].map((n) => [n, usePlayerPhoto(n, 'football')] as const),
  });
  ask();
  await sleep(25000);
  const got = ask();
  for (const [k, v] of Object.entries(got)) {
    console.log('PHOTOS', k, `${v.filter(([, u]) => u).length}/${v.length}`, 'missing:', v.filter(([, u]) => !u).map(([n]) => n).join(', '));
    console.log('PHOTOS', k, 'sample', JSON.stringify(v.filter(([, u]) => u).slice(0, 3)));
  }
  console.log('F1 headshots', `${drivers.filter((d) => heads?.of(d.name)).length}/${drivers.length}`, drivers.filter((d) => !heads?.of(d.name)).map((d) => d.name).join(', '), heads?.of(drivers[0]?.name ?? ''));
  console.log('F1 wiki titles', drivers.slice(0, 4).map((d) => d.wiki).join(', '));
}
main();
