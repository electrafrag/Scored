import { getJson } from './http';

const BASE = 'https://api.jolpi.ca/ergast/f1';

export type DriverRow = { pos: number; name: string; team: string; points: number; wins: number; code?: string; wiki?: string };
export type ConstructorRow = { pos: number; name: string; points: number; wins: number };
export type Race = { round: number; name: string; circuit: string; locality: string; country: string; date: string; time?: string; start: number };
export type RaceResult = { pos: string; driver: string; team: string; time: string; grid: string; status: string; points: string; wiki?: string };

/** Article title from the driver's Wikipedia link, used to find a photo. */
function wikiTitle(url?: string): string | undefined {
  const m = /\/wiki\/([^?#]+)/.exec(url ?? '');
  if (!m) return undefined;
  try {
    return decodeURIComponent(m[1]).replace(/_/g, ' ');
  } catch {
    return undefined;
  }
}

const plain = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** ESPN's headshots, keyed by full name and by family name (ESPN and Jolpica do not always agree on first names). */
export async function f1Headshots(): Promise<{ of: (name: string) => string | null }> {
  const r = await getJson('https://site.api.espn.com/apis/v2/sports/racing/f1/standings');
  const full = new Map<string, string>();
  const family = new Map<string, string | null>();
  for (const c of r?.children ?? [])
    for (const e of c.standings?.entries ?? []) {
      const a = e.athlete;
      if (!a?.id || !a.displayName) continue;
      const url = `https://a.espncdn.com/i/headshots/rpm/players/full/${a.id}.png`;
      const key = plain(a.displayName);
      full.set(key, url);
      const last = key.split(' ').slice(-1)[0];
      family.set(last, family.has(last) && family.get(last) !== url ? null : url);
    }
  return { of: (name) => full.get(plain(name)) ?? family.get(plain(name).split(' ').slice(-1)[0]) ?? null };
}

export async function driverStandings(): Promise<{ season: string; rows: DriverRow[] }> {
  const r = await getJson(`${BASE}/current/driverStandings.json`);
  const list = r?.MRData?.StandingsTable?.StandingsLists?.[0];
  return {
    season: list?.season ?? '',
    rows: (list?.DriverStandings ?? []).map((d: any) => ({
      pos: Number(d.position),
      name: `${d.Driver?.givenName} ${d.Driver?.familyName}`,
      team: d.Constructors?.[0]?.name ?? '',
      points: Number(d.points),
      wins: Number(d.wins),
      code: d.Driver?.code,
      wiki: wikiTitle(d.Driver?.url),
    })),
  };
}
export async function constructorStandings(): Promise<ConstructorRow[]> {
  const r = await getJson(`${BASE}/current/constructorStandings.json`);
  const list = r?.MRData?.StandingsTable?.StandingsLists?.[0];
  return (list?.ConstructorStandings ?? []).map((c: any) => ({
    pos: Number(c.position),
    name: c.Constructor?.name,
    points: Number(c.points),
    wins: Number(c.wins),
  }));
}
export async function calendar(): Promise<Race[]> {
  const r = await getJson(`${BASE}/current.json`);
  return (r?.MRData?.RaceTable?.Races ?? []).map((x: any) => ({
    round: Number(x.round),
    name: x.raceName,
    circuit: x.Circuit?.circuitName,
    locality: x.Circuit?.Location?.locality,
    country: x.Circuit?.Location?.country,
    date: x.date,
    time: x.time,
    start: Date.parse(`${x.date}T${x.time ?? '12:00:00Z'}`),
  }));
}
export async function lastRace(): Promise<{ name: string; results: RaceResult[] } | null> {
  const r = await getJson(`${BASE}/current/last/results.json`);
  const race = r?.MRData?.RaceTable?.Races?.[0];
  if (!race) return null;
  return {
    name: race.raceName,
    results: (race.Results ?? []).map((x: any) => ({
      pos: x.position,
      driver: `${x.Driver?.givenName} ${x.Driver?.familyName}`,
      wiki: wikiTitle(x.Driver?.url),
      team: x.Constructor?.name ?? '',
      time: x.Time?.time ?? x.status ?? '',
      grid: x.grid,
      status: x.status,
      points: x.points,
    })),
  };
}
