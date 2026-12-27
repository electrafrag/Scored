/** Formula 1 (Jolpica, back to 1950) and MotoGP (motogp.com's results feed, back to 1949), one shape for both. */
import { getJson } from './http';

export type Series = 'f1' | 'motogp';
export type Race = { id: string; round: number; name: string; place: string; start: number; done: boolean };
export type Standing = { pos: string; name: string; team: string; points: number; wins?: number; wiki?: string; summed?: boolean };
export type Finisher = { pos: string; name: string; team: string; time: string; points?: number; wiki?: string };
export type Session = { title: string; rows: Finisher[] };

const cache = new Map<string, { t: number; v: Promise<any> }>();
function get(url: string): Promise<any> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.t < 10 * 60_000) return hit.v;
  const v = getJson(url, undefined, 25000);
  cache.set(url, { t: Date.now(), v });
  v.catch(() => cache.delete(url));
  return v;
}

export const FIRST_YEAR: Record<Series, number> = { f1: 1950, motogp: 1949 };

// ------------------------------------------------------------- Formula 1
const F1 = 'https://api.jolpi.ca/ergast/f1';
const wikiTitle = (url?: string) => {
  const m = /\/wiki\/([^?#]+)/.exec(url ?? '');
  try { return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : undefined; } catch { return undefined; }
};
const who = (d: any) => `${d?.givenName ?? ''} ${d?.familyName ?? ''}`.trim();

// ---------------------------------------------------------------- MotoGP
const GP = 'https://api.motogp.pulselive.com/motogp/v1/results';
async function gpSeason(year: number): Promise<{ season: string; category: string }> {
  const seasons: any[] = await get(`${GP}/seasons`);
  const s = seasons.find((x) => Number(x.year) === year);
  if (!s) throw new Error(`No MotoGP data for ${year}`);
  const cats: any[] = await get(`${GP}/categories?seasonUuid=${s.id}`);
  // the premier class was 500cc before 2002
  const top = cats.find((c) => /motogp/i.test(c.name)) ?? cats.find((c) => /500/.test(c.name)) ?? cats[0];
  if (!top) throw new Error(`No MotoGP classes listed for ${year}`);
  return { season: s.id, category: top.id };
}
const rider = (r: any) => r?.full_name ?? `${r?.name ?? ''} ${r?.surname ?? ''}`.trim();
const maker = (x: any) => x?.team?.name ?? x?.constructor?.name ?? (typeof x?.constructor === 'string' ? x.constructor : '');

export async function races(series: Series, year: number): Promise<Race[]> {
  if (series === 'f1') {
    const r = await get(`${F1}/${year}.json?limit=100`);
    return (r?.MRData?.RaceTable?.Races ?? []).map((x: any) => {
      const start = Date.parse(`${x.date}T${x.time ?? '12:00:00Z'}`);
      return { id: String(x.round), round: Number(x.round), name: x.raceName, place: [x.Circuit?.circuitName, x.Circuit?.Location?.country].filter(Boolean).join(', '), start, done: start + 3 * 3600_000 < Date.now() };
    });
  }
  const { season } = await gpSeason(year);
  const list: any[] = await get(`${GP}/events?seasonUuid=${season}`);
  return list
    .filter((e) => !e.test)
    .map((e) => ({ id: e.id, round: 0, name: e.sponsored_name || e.name, place: [e.circuit?.name, e.circuit?.nation ?? e.circuit?.country ?? e.country?.name].filter((x) => typeof x === 'string').join(', '), start: Date.parse(e.date_start), done: Date.parse(e.date_end) + 86400_000 < Date.now() }))
    .sort((a, b) => a.start - b.start)
    .map((e, i) => ({ ...e, round: i + 1 }));
}

export async function raceResults(series: Series, year: number, race: Race): Promise<Session[]> {
  if (series === 'f1') {
    const [main, sprint] = await Promise.all([get(`${F1}/${year}/${race.id}/results.json?limit=100`), get(`${F1}/${year}/${race.id}/sprint.json?limit=100`).catch(() => null)]);
    const rows = (list: any[]): Finisher[] => (list ?? []).map((x) => ({ pos: x.positionText ?? x.position, name: who(x.Driver), team: x.Constructor?.name ?? '', time: x.Time?.time ?? x.status ?? '', points: Number(x.points) || 0, wiki: wikiTitle(x.Driver?.url) }));
    return [
      { title: 'Grand Prix', rows: rows(main?.MRData?.RaceTable?.Races?.[0]?.Results) },
      { title: 'Sprint', rows: rows(sprint?.MRData?.RaceTable?.Races?.[0]?.SprintResults) },
    ].filter((s) => s.rows.length);
  }
  const { category } = await gpSeason(year);
  const sessions: any[] = await get(`${GP}/sessions?eventUuid=${race.id}&categoryUuid=${category}`);
  const wanted = sessions.filter((s) => s.type === 'RAC' || s.type === 'SPR').sort((a, b) => (a.type === 'RAC' ? -1 : 1) - (b.type === 'RAC' ? -1 : 1));
  const out = await Promise.all(wanted.map(async (s, i): Promise<Session> => {
    const c = await get(`${GP}/session/${s.id}/classification?test=false`);
    return {
      title: s.type === 'SPR' ? 'Sprint' : wanted.filter((w) => w.type === 'RAC').length > 1 ? `Race ${i + 1}` : 'Race',
      rows: (c?.classification ?? []).map((x: any) => ({ pos: x.position ? String(x.position) : 'R', name: rider(x.rider), team: maker(x), time: (x.position === 1 ? x.time : x.gap?.first ? `+${x.gap.first}` : x.gap_first ? `+${x.gap_first}` : x.time) ?? '', points: x.points })),
    };
  }));
  return out.filter((s) => s.rows.length);
}

export async function riderStandings(series: Series, year: number): Promise<Standing[]> {
  if (series === 'f1') {
    const r = await get(`${F1}/${year}/driverStandings.json?limit=100`);
    return (r?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? []).map((d: any) => ({ pos: d.position ?? d.positionText, name: who(d.Driver), team: d.Constructors?.map((c: any) => c.name).join(', ') ?? '', points: Number(d.points), wins: Number(d.wins), wiki: wikiTitle(d.Driver?.url) }));
  }
  const { season, category } = await gpSeason(year);
  try {
    const r = await get(`${GP}/standings?seasonUuid=${season}&categoryUuid=${category}`);
    if (r?.classification?.length) return r.classification.map((x: any) => ({ pos: String(x.position), name: rider(x.rider), team: maker(x), points: Number(x.points), wins: x.race_wins }));
  } catch {
    // the feed has withdrawn this table (code 410): add it up from the race results instead
  }
  return summed(year);
}

async function summed(year: number): Promise<Standing[]> {
  const done = (await races('motogp', year)).filter((r) => r.done);
  const total = new Map<string, Standing & { wins: number }>();
  // four at a time; if any race cannot be read the table is not shown, because partial totals would be wrong
  for (let i = 0; i < done.length; i += 4) {
    const batch = await Promise.all(done.slice(i, i + 4).map((r) => raceResults('motogp', year, r)));
    for (const session of batch.flat()) {
      for (const f of session.rows) {
        const t = total.get(f.name) ?? { pos: '', name: f.name, team: f.team, points: 0, wins: 0, summed: true };
        t.points += Number(f.points) || 0;
        if (f.pos === '1' && session.title !== 'Sprint') t.wins++;
        t.team = f.team || t.team;
        total.set(f.name, t);
      }
    }
  }
  return [...total.values()].sort((a, b) => b.points - a.points || b.wins - a.wins).map((t, i) => ({ ...t, pos: String(i + 1) }));
}

/** Who won each Grand Prix of a Formula 1 season, by round. */
export async function f1Winners(year: number): Promise<Record<string, { name: string; team: string }>> {
  const r = await get(`${F1}/${year}/results/1.json?limit=100`);
  return Object.fromEntries((r?.MRData?.RaceTable?.Races ?? []).map((x: any) => [String(x.round), { name: who(x.Results?.[0]?.Driver), team: x.Results?.[0]?.Constructor?.name ?? '' }]));
}

/** Constructors' championship: Formula 1 from 1958; MotoGP's feed has none. */
export async function teamStandings(year: number): Promise<Standing[]> {
  const r = await get(`${F1}/${year}/constructorStandings.json?limit=100`);
  return (r?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? []).map((c: any) => ({ pos: c.position ?? c.positionText, name: c.Constructor?.name ?? '', team: '', points: Number(c.points), wins: Number(c.wins), wiki: wikiTitle(c.Constructor?.url) }));
}

/** Who won the premier class at this circuit in the five seasons before. A season without it is left out. */
export async function motoHistory(year: number, circuit: string): Promise<{ year: number; name: string; team: string; time: string }[]> {
  const found = await Promise.all([1, 2, 3, 4, 5].map(async (back) => {
    try {
      const y = year - back;
      const race = (await races('motogp', y)).find((r) => r.done && r.place.split(',')[0] === circuit);
      if (!race) return null;
      const sessions = await raceResults('motogp', y, race);
      const first = sessions.find((s) => s.title !== 'Sprint')?.rows.find((r) => r.pos === '1');
      return first ? { year: y, name: first.name, team: first.team, time: first.time } : null;
    } catch {
      return null;
    }
  }));
  return found.filter((x) => !!x);
}
