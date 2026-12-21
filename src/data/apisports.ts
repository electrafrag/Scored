import { HttpError, getJson } from './http';
import { AsyncStorage, readJson, writeJson } from './storage';
import type { Fetched, Team, TableGroup } from './types';

const BASE = 'https://v3.football.api-sports.io';
const H = 3_600_000;
const DAY = 24 * H;
const DAILY_BUDGET = 95;

export class NoKeyError extends Error {
  constructor() {
    super('Add your API-Sports key in Profile > Data to load league, team and player pages.');
  }
}
export class PlanError extends Error {
  constructor(public maxSeason: number | null, message: string) {
    super(message);
  }
}

let apiKey = process.env.EXPO_PUBLIC_API_SPORTS_KEY ?? '';
export const setApiKey = (k: string) => {
  apiKey = k.trim();
};
export const hasApiKey = () => apiKey.length > 0;

const today = () => new Date().toISOString().slice(0, 10);
type Quota = { day: string; used: number; remaining?: number; maxSeason?: number };
let quota: Quota | null = null;
async function loadQuota(): Promise<Quota> {
  if (!quota) quota = (await readJson<Quota>('apisports:quota')) ?? { day: today(), used: 0 };
  if (quota.day !== today()) quota = { day: today(), used: 0, maxSeason: quota.maxSeason };
  return quota;
}
const saveQuota = () => writeJson('apisports:quota', quota);
export async function requestsRemaining(): Promise<number | null> {
  const q = await loadQuota();
  return q.remaining ?? null;
}

export async function defaultSeason(): Promise<number> {
  const q = await loadQuota();
  const n = new Date();
  const calendar = n.getMonth() >= 6 ? n.getFullYear() : n.getFullYear() - 1;
  return q.maxSeason ? Math.min(q.maxSeason, calendar) : calendar;
}

async function call(path: string): Promise<any> {
  const q = await loadQuota();
  q.used += 1;
  let res: Response;
  res = await fetch(`${BASE}/${path}`, { headers: { 'x-apisports-key': apiKey } });
  const rem = Number(res.headers.get('x-ratelimit-requests-remaining'));
  if (Number.isFinite(rem) && res.headers.get('x-ratelimit-requests-remaining') != null) q.remaining = rem;
  await saveQuota();
  if (!res.ok) throw new HttpError(res.status, `API error ${res.status}`);
  const body = await res.json();
  const errors = body?.errors;
  if (errors && !Array.isArray(errors) && Object.keys(errors).length) {
    const msg = Object.values(errors).join(' ');
    if ('plan' in errors) {
      const years = (msg.match(/\d{4}/g) ?? []).map(Number);
      throw new PlanError(years.length ? Math.max(...years) : null, msg);
    }
    throw new Error(msg);
  }
  return body;
}

async function budgetLeft(): Promise<boolean> {
  const q = await loadQuota();
  return q.used < DAILY_BUDGET && (q.remaining == null || q.remaining > 2);
}

/** Disk-cached GET. Expired entries are reused when a refresh fails or the budget is gone. */
async function raw(path: string, ttl: number): Promise<{ body: any; at: number; stale: boolean }> {
  const key = `apisports:${path}`;
  const cached = await readJson<{ t: number; body: any }>(key);
  if (cached && Date.now() - cached.t < ttl) return { body: cached.body, at: cached.t, stale: false };
  if (!apiKey) {
    if (cached) return { body: cached.body, at: cached.t, stale: true };
    throw new NoKeyError();
  }
  if (!(await budgetLeft())) {
    if (cached) return { body: cached.body, at: cached.t, stale: true };
    throw new Error('Daily request limit reached. Cached pages still work; try again tomorrow.');
  }
  try {
    const body = await call(path);
    const now = Date.now();
    await writeJson(key, { t: now, body });
    return { body, at: now, stale: false };
  } catch (e) {
    if (e instanceof PlanError) {
      if (e.maxSeason) {
        const q = await loadQuota();
        q.maxSeason = e.maxSeason;
        await saveQuota();
      }
      throw e;
    }
    if (cached) return { body: cached.body, at: cached.t, stale: true };
    throw e;
  }
}

async function get<T>(path: string, ttl: number, parse: (r: any[]) => T): Promise<Fetched<T>> {
  const { body, at, stale } = await raw(path, ttl);
  return { data: parse(body?.response ?? []), at, stale };
}

async function seasoned<T>(season: number | undefined, run: (s: number) => Promise<Fetched<T>>): Promise<Fetched<T>> {
  const s = season ?? (await defaultSeason());
  try {
    return { ...(await run(s)), season: s };
  } catch (e) {
    if (e instanceof PlanError && season == null && e.maxSeason && e.maxSeason !== s) {
      return { ...(await run(e.maxSeason)), season: e.maxSeason };
    }
    throw e;
  }
}

const tm = (t: any): Team => ({ id: t?.id, name: t?.name ?? '', logo: t?.logo ?? null });
const enc = (s: string) => encodeURIComponent(s.trim());
const num = (v: any): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// ------------------------------------------------------------------ league
export type LeagueDetail = { id: number; name: string; logo?: string | null; country: string; flag?: string | null; seasons: number[]; current: number | null };
export const league = (id: number) =>
  get(`leagues?id=${id}`, 7 * DAY, (r): LeagueDetail | null => {
    const o = r[0];
    if (!o) return null;
    const seasons: any[] = o.seasons ?? [];
    return {
      id,
      name: o.league?.name ?? 'League',
      logo: o.league?.logo,
      country: o.country?.name ?? '',
      flag: o.country?.flag,
      seasons: seasons.map((s) => s.year).sort((a, b) => b - a),
      current: seasons.find((s) => s.current)?.year ?? null,
    };
  });

export const standings = (leagueId: number, season?: number) =>
  seasoned(season, (s) =>
    get(`standings?league=${leagueId}&season=${s}`, 3 * H, (r): TableGroup[] => {
      const groups: any[][] = r[0]?.league?.standings ?? [];
      return groups
        .map((g) => ({
          name: g[0]?.group ?? '',
          rows: g.map((row) => ({
            rank: row.rank,
            team: tm(row.team),
            played: row.all?.played ?? 0,
            win: row.all?.win ?? 0,
            draw: row.all?.draw ?? 0,
            lose: row.all?.lose ?? 0,
            gf: row.all?.goals?.for ?? 0,
            ga: row.all?.goals?.against ?? 0,
            points: row.points ?? 0,
            form: row.form ?? '',
            description: row.description ?? '',
          })),
        }))
        .filter((g) => g.rows.length);
    }),
  );

export type Fixture = {
  id: number;
  date: number;
  status: string;
  statusShort: string;
  league: string;
  home: Team;
  away: Team;
  homeGoals: number | null;
  awayGoals: number | null;
};
const parseFixture = (o: any): Fixture => ({
  id: o.fixture?.id,
  date: new Date(o.fixture?.date).getTime(),
  status: o.fixture?.status?.long ?? '',
  statusShort: o.fixture?.status?.short ?? '',
  league: o.league?.name ?? '',
  home: tm(o.teams?.home),
  away: tm(o.teams?.away),
  homeGoals: num(o.goals?.home),
  awayGoals: num(o.goals?.away),
});
export const leagueFixtures = (leagueId: number, season?: number) =>
  seasoned(season, (s) =>
    get(`fixtures?league=${leagueId}&season=${s}`, H, (r) => r.map(parseFixture).sort((a, b) => a.date - b.date)),
  );
export const teamFixtures = (teamId: number, season?: number) =>
  seasoned(season, (s) =>
    get(`fixtures?team=${teamId}&season=${s}`, H, (r) => r.map(parseFixture).sort((a, b) => a.date - b.date)),
  );

export type PlayerRank = { id: number; name: string; photo?: string | null; team: Team; value: number; apps: number | null };
const ranking = (ep: string, leagueId: number, season: number | undefined, pick: (st: any) => any) =>
  seasoned(season, (s) =>
    get(`${ep}?league=${leagueId}&season=${s}`, 6 * H, (r): PlayerRank[] =>
      r
        .map((o) => {
          const st = o.statistics?.[0];
          if (!st) return null;
          return {
            id: o.player?.id,
            name: o.player?.name,
            photo: o.player?.photo,
            team: tm(st.team),
            value: num(pick(st)) ?? 0,
            apps: num(st.games?.appearences),
          };
        })
        .filter(Boolean) as PlayerRank[],
    ),
  );
export const topScorers = (l: number, s?: number) => ranking('players/topscorers', l, s, (st) => st.goals?.total);
export const topAssists = (l: number, s?: number) => ranking('players/topassists', l, s, (st) => st.goals?.assists);

// -------------------------------------------------------------------- team
export type TeamInfo = { team: Team; code?: string; country?: string; founded?: number | null; national: boolean; venue: { name?: string; city?: string; capacity?: number | null; image?: string | null } };
export const team = (id: number) =>
  get(`teams?id=${id}`, 7 * DAY, (r): TeamInfo | null => {
    const o = r[0];
    if (!o) return null;
    return {
      team: tm(o.team),
      code: o.team?.code,
      country: o.team?.country,
      founded: num(o.team?.founded),
      national: !!o.team?.national,
      venue: { name: o.venue?.name, city: o.venue?.city, capacity: num(o.venue?.capacity), image: o.venue?.image },
    };
  });
export type Coach = { name: string; photo?: string | null; nationality?: string; age?: number | null };
export const coach = (teamId: number) =>
  get(`coachs?team=${teamId}`, 3 * DAY, (r): Coach | null => {
    const c = r.find((x: any) => (x.career ?? []).some((k: any) => k.team?.id === teamId && k.end == null));
    return c ? { name: c.name, photo: c.photo, nationality: c.nationality, age: num(c.age) } : null;
  });
export type SquadPlayer = { id: number; name: string; age: number | null; number: number | null; position: string; photo?: string | null };
export const squad = (teamId: number) =>
  get(`players/squads?team=${teamId}`, DAY, (r): SquadPlayer[] =>
    (r[0]?.players ?? []).map((p: any) => ({ id: p.id, name: p.name, age: num(p.age), number: num(p.number), position: p.position ?? '', photo: p.photo })),
  );

// ------------------------------------------------------------------ player
export type SeasonStat = {
  team: Team;
  league: string;
  leagueLogo?: string | null;
  apps: number | null;
  minutes: number | null;
  rating: number | null;
  position?: string;
  goals: number | null;
  assists: number | null;
  shots: number | null;
  passes: number | null;
  yellow: number | null;
  red: number | null;
};
export type PlayerProfile = {
  id: number;
  name: string;
  age: number | null;
  birthDate?: string;
  birthPlace?: string;
  nationality?: string;
  height?: string;
  weight?: string;
  injured: boolean;
  photo?: string | null;
  stats: SeasonStat[];
};
export const player = (id: number, season?: number) =>
  seasoned(season, (s) =>
    get(`players?id=${id}&season=${s}`, DAY, (r): PlayerProfile | null => {
      const o = r[0];
      if (!o) return null;
      const p = o.player ?? {};
      return {
        id,
        name: p.name,
        age: num(p.age),
        birthDate: p.birth?.date,
        birthPlace: [p.birth?.place, p.birth?.country].filter(Boolean).join(', '),
        nationality: p.nationality,
        height: p.height,
        weight: p.weight,
        injured: !!p.injured,
        photo: p.photo,
        stats: (o.statistics ?? []).map((st: any): SeasonStat => ({
          team: tm(st.team),
          league: st.league?.name ?? '',
          leagueLogo: st.league?.logo,
          apps: num(st.games?.appearences),
          minutes: num(st.games?.minutes),
          rating: num(st.games?.rating),
          position: st.games?.position,
          goals: num(st.goals?.total),
          assists: num(st.goals?.assists),
          shots: num(st.shots?.total),
          passes: num(st.passes?.total),
          yellow: num(st.cards?.yellow),
          red: num(st.cards?.red),
        })),
      };
    }),
  );

export type Transfer = { date: string; type: string | null; from: Team | null; to: Team | null };
export const transfers = (playerId: number) =>
  get(`transfers?player=${playerId}`, 3 * DAY, (r): Transfer[] =>
    (r[0]?.transfers ?? [])
      .map((t: any) => ({
        date: t.date,
        type: t.type ?? null,
        from: t.teams?.out?.id ? tm(t.teams.out) : null,
        to: t.teams?.in?.id ? tm(t.teams.in) : null,
      }))
      .sort((a: Transfer, b: Transfer) => (a.date < b.date ? 1 : -1)),
  );

export type Injury = { type: string; reason: string; date: string; team: string };
export const injuries = (playerId: number, season?: number) =>
  seasoned(season, (s) =>
    get(`injuries?player=${playerId}&season=${s}`, 12 * H, (r): Injury[] => {
      const seen = new Set<string>();
      return r
        .map((i) => ({ type: i.player?.type ?? '', reason: i.player?.reason ?? '', date: (i.fixture?.date ?? '').slice(0, 10), team: i.team?.name ?? '' }))
        .filter((i) => {
          const k = i.date + i.reason;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
    }),
  );

// ------------------------------------------------------------------ search
export type SearchResults = {
  teams: { team: Team; country?: string }[];
  players: { id: number; name: string; age: number | null; nationality?: string; photo?: string | null }[];
  leagues: { id: number; name: string; logo?: string | null; country?: string }[];
};
export async function search(query: string): Promise<Fetched<SearchResults>> {
  const term = enc(query);
  const [t, p, l] = await Promise.allSettled([
    get(`teams?search=${term}`, DAY, (r) => r.map((o) => ({ team: tm(o.team), country: o.team?.country }))),
    get(`players/profiles?search=${term}`, DAY, (r) =>
      r.filter((o) => o.player?.id).map((o) => ({ id: o.player.id, name: o.player.name, age: num(o.player.age), nationality: o.player.nationality, photo: o.player.photo })),
    ),
    get(`leagues?search=${term}`, DAY, (r) => r.map((o) => ({ id: o.league?.id, name: o.league?.name, logo: o.league?.logo, country: o.country?.name }))),
  ]);
  if (t.status === 'rejected' && p.status === 'rejected' && l.status === 'rejected') throw t.reason;
  const ok = [t, p, l].filter((x): x is PromiseFulfilledResult<Fetched<any>> => x.status === 'fulfilled');
  return {
    data: {
      teams: t.status === 'fulfilled' ? t.value.data : [],
      players: p.status === 'fulfilled' ? p.value.data : [],
      leagues: l.status === 'fulfilled' ? l.value.data : [],
    },
    at: Math.min(...ok.map((x) => x.value.at)),
    stale: ok.some((x) => x.value.stale),
  };
}

export const FAMOUS_LEAGUES = [
  { id: 39, name: 'Premier League', country: 'England' },
  { id: 140, name: 'La Liga', country: 'Spain' },
  { id: 135, name: 'Serie A', country: 'Italy' },
  { id: 78, name: 'Bundesliga', country: 'Germany' },
  { id: 61, name: 'Ligue 1', country: 'France' },
  { id: 2, name: 'Champions League', country: 'Europe' },
  { id: 197, name: 'Super League 1', country: 'Greece' },
];
export const leagueLogo = (id: number) => `https://media.api-sports.io/football/leagues/${id}.png`;

export async function popular(): Promise<Fetched<{ teams: Team[]; players: PlayerRank[] }>> {
  const tables = await Promise.allSettled([39, 140, 135, 78, 61].map((id) => standings(id)).map((p) => p));
  const scorers = await Promise.allSettled([39, 140, 135].map((id) => topScorers(id)));
  const t = tables.filter((x): x is PromiseFulfilledResult<Fetched<TableGroup[]>> => x.status === 'fulfilled');
  const p = scorers.filter((x): x is PromiseFulfilledResult<Fetched<PlayerRank[]>> => x.status === 'fulfilled');
  if (!t.length && !p.length) {
    const failed = [...tables, ...scorers].find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined;
    throw failed?.reason ?? new Error('Nothing to show');
  }
  return {
    data: {
      teams: t.flatMap((x) => x.value.data[0]?.rows.slice(0, 4).map((r) => r.team) ?? []),
      players: p.flatMap((x) => x.value.data.slice(0, 5)),
    },
    at: Math.min(...[...t, ...p].map((x) => x.value.at)),
    stale: [...t, ...p].some((x) => x.value.stale),
  };
}

/** Resolve an ESPN team name to an API-Sports team id (cached search). */
export async function resolveTeamId(name: string): Promise<number | null> {
  const r = await get(`teams?search=${enc(name.split(' ').slice(-1)[0].length > 3 ? name.split(' ').slice(-1)[0] : name)}`, 7 * DAY, (rows) =>
    rows.map((o) => tm(o.team)),
  );
  const lower = name.toLowerCase();
  const exact = r.data.find((t) => t.name.toLowerCase() === lower) ?? r.data.find((t) => lower.includes(t.name.toLowerCase()) || t.name.toLowerCase().includes(lower));
  return exact ? Number(exact.id) : null;
}

export async function clearApiCache() {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('apisports:'));
  await AsyncStorage.multiRemove(keys);
}
