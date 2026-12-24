/** EuroLeague from the competition's own public feeds (no key). ESPN does not carry it. */
import { getJson } from './http';
import { parseExtra } from './matchExtra';
import type { BoxPlayer, Match, MatchDetail, MatchStatus, StatRow, Team } from './types';

const API = 'https://api-live.euroleague.net/v2/competitions/E/seasons';
const LIVE = 'https://live.euroleague.net/api';
export const EL_FEED = 'basketball/euroleague';

/** The season that starts in autumn 2026 is E2026. */
export const elSeason = (d = new Date()) => `E${d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1}`;

const cache = new Map<string, { t: number; v: any[] }>();
async function seasonGames(season: string): Promise<any[]> {
  const hit = cache.get(season);
  if (hit && Date.now() - hit.t < 30_000) return hit.v;
  const root = await getJson(`${API}/${season}/games`, { headers: { Accept: 'application/json' } }, 25000);
  const v: any[] = Array.isArray(root) ? root : root?.data ?? [];
  cache.set(season, { t: Date.now(), v });
  return v;
}

const startOf = (g: any) => {
  const s = String(g.utcDate ?? g.date ?? '');
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`).getTime();
};
const title = (s: string) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
const team = (side: any): Team => {
  const c = side?.club ?? {};
  return { id: c.code, name: c.name ?? c.code ?? 'Team', short: c.abbreviatedName ?? c.editorialName ?? c.tvCode, logo: c.images?.crest ?? null };
};

/** The in-game header: empty before tip-off. */
// the live feeds capitalise their field names; accept either spelling
const header = async (season: string, code: number) => {
  const h = await getJson(`${LIVE}/Header?gamecode=${code}&seasoncode=${season}`, undefined, 8000).catch(() => null);
  return h ? Object.fromEntries(Object.entries(h).map(([k, v]) => [k.charAt(0).toUpperCase() + k.slice(1), v])) as any : null;
};
const inWindow = (g: any) => !g.played && Date.now() >= startOf(g) - 10 * 60_000 && Date.now() < startOf(g) + 3 * 3600_000;

function periods(g: any): Match['periods'] {
  const of = (s: any) => {
    const p = s?.partials ?? {};
    const extra = Object.keys(p.extraPeriods ?? {}).sort((a, b) => Number(a) - Number(b)).map((k) => Number(p.extraPeriods[k]));
    return [p.partials1, p.partials2, p.partials3, p.partials4].map(Number).concat(extra);
  };
  const h = of(g.local);
  const a = of(g.road);
  const out = h.map((v, i) => ({ label: i < 4 ? `Q${i + 1}` : `OT${i - 3}`, home: v, away: a[i] })).filter((p) => Number.isFinite(p.home) && Number.isFinite(p.away) && p.home + p.away > 0);
  return out.length ? out : undefined;
}

function toMatch(g: any, season: string, h?: any): Match {
  let status: MatchStatus = g.played ? 'finished' : 'scheduled';
  let homeScore: number | null = g.played ? Number(g.local?.score) : null;
  let awayScore: number | null = g.played ? Number(g.road?.score) : null;
  let clock: string | null = null;
  if (!g.played && h && (h.ScoreA != null || h.Live)) {
    const left = String(h.RemainingPartialTime ?? '').trim();
    const over = Number(String(h.GameTime ?? '').split(':')[0]) >= 40 && left === '00:00' && h.ScoreA !== h.ScoreB;
    if (h.Live || over) {
      status = over ? 'finished' : 'live';
      homeScore = Number(h.ScoreA) || 0;
      awayScore = Number(h.ScoreB) || 0;
      clock = [h.Quarter ? `Q${parseInt(h.Quarter, 10) || h.Quarter}` : '', left].filter(Boolean).join(' ');
    }
  }
  return {
    id: String(g.identifier ?? `${season}_${g.gameCode}`),
    sport: 'basketball',
    feed: EL_FEED,
    league: 'EuroLeague',
    leagueSlug: 'euroleague',
    leagueLogo: null,
    home: team(g.local),
    away: team(g.road),
    homeScore,
    awayScore,
    status,
    clock,
    kickoff: startOf(g),
    venue: g.venue?.name ? title(g.venue.name) : null,
    off: /postpon|cancel/i.test(String(g.gameStatus ?? '')) ? 'Postp.' : null,
    periods: status === 'finished' ? periods(g) : undefined,
  };
}

/** Games tipping off on one local calendar day. */
export async function elDay(date: Date): Promise<Match[]> {
  const season = elSeason(date);
  const games = (await seasonGames(season)).filter((g) => new Date(startOf(g)).toDateString() === date.toDateString());
  return Promise.all(games.map(async (g) => toMatch(g, season, inWindow(g) ? await header(season, g.gameCode) : undefined)));
}

export type ElRow = { id: string; name: string; logo?: string | null; played: number; won: number; lost: number; diff: number };
export type ElSeasonPage = { season: string; table: ElRow[]; results: Match[]; fixtures: Match[] };

export async function elSeasonPage(year?: number): Promise<ElSeasonPage> {
  const season = year ? `E${year}` : elSeason();
  const games = await seasonGames(season);
  const rows = new Map<string, ElRow>();
  const row = (side: any) => {
    const t = team(side);
    let r = rows.get(String(t.id));
    if (!r) rows.set(String(t.id), (r = { id: String(t.id), name: t.name, logo: t.logo, played: 0, won: 0, lost: 0, diff: 0 }));
    return r;
  };
  for (const g of games) {
    const phase = typeof g.phaseType === 'string' ? g.phaseType : g.phaseType?.code;
    if (phase && phase !== 'RS') continue;
    const h = row(g.local);
    const a = row(g.road);
    if (!g.played) continue;
    const d = Number(g.local.score) - Number(g.road.score);
    h.played++; a.played++;
    h.diff += d; a.diff -= d;
    (d > 0 ? h : a).won++;
    (d > 0 ? a : h).lost++;
  }
  const all = games.map((g) => toMatch(g, season)).sort((x, y) => x.kickoff - y.kickoff);
  return {
    season: `${season.slice(1)}-${String(Number(season.slice(3)) + 1).padStart(2, '0')}`,
    table: [...rows.values()].sort((a, b) => b.won - a.won || a.lost - b.lost || b.diff - a.diff),
    results: all.filter((m) => m.status === 'finished').reverse().slice(0, 40),
    fixtures: all.filter((m) => m.status !== 'finished' && m.kickoff > Date.now() - 3 * 3600_000).slice(0, 40),
  };
}

function boxPlayers(side: any): BoxPlayer[] {
  return (side?.PlayersStats ?? []).map((p: any): BoxPlayer => {
    const [last, first] = String(p.Player ?? '').split(',').map((s) => s.trim());
    const played = !/DNP/i.test(String(p.Minutes ?? '')) && !!p.Minutes;
    const stats: Record<string, string> = {};
    if (played) {
      stats.MIN = String(p.Minutes).split(':')[0];
      if (p.Points != null) stats.PTS = String(p.Points);
      if (p.TotalRebounds != null) stats.REB = String(p.TotalRebounds);
      if (p.Assistances != null) stats.AST = String(p.Assistances);
    }
    return { id: '', name: title(first ? `${first} ${last}` : last ?? ''), photo: null, number: String(p.Dorsal ?? ''), pos: '', starter: !!Number(p.IsStarter), played, stats };
  });
}

const TOTALS: [string, string, string?][] = [
  ['2-pointers', 'FieldGoalsMade2', 'FieldGoalsAttempted2'], ['3-pointers', 'FieldGoalsMade3', 'FieldGoalsAttempted3'], ['Free throws', 'FreeThrowsMade', 'FreeThrowsAttempted'],
  ['Rebounds', 'TotalRebounds'], ['Offensive rebounds', 'OffensiveRebounds'], ['Assists', 'Assistances'], ['Steals', 'Steals'], ['Turnovers', 'Turnovers'], ['Blocks', 'BlocksFavour'], ['Fouls', 'FoulsCommited'],
];

/** `id` looks like E2026_47. */
export async function elMatch(id: string): Promise<MatchDetail> {
  const [season, num] = id.split('_');
  const code = Number(num);
  const g = (await seasonGames(season)).find((x) => Number(x.gameCode) === code);
  if (!g) throw new Error('Match not found');
  const started = g.played || Date.now() >= startOf(g);
  const [h, box] = await Promise.all([
    started && !g.played ? header(season, code) : null,
    started ? getJson(`${LIVE}/Boxscore?gamecode=${code}&seasoncode=${season}`, undefined, 12000).catch(() => null) : null,
  ]);
  const [a, b] = [box?.Stats?.[0], box?.Stats?.[1]];
  const stats: StatRow[] = [];
  for (const [label, made, tried] of TOTALS) {
    const x = a?.totr;
    const y = b?.totr;
    if (x?.[made] == null || y?.[made] == null) continue;
    const show = (s: any) => (tried && s[tried] != null ? `${s[made]}/${s[tried]}` : String(s[made]));
    stats.push({ label, home: show(x), away: show(y) });
  }
  const extra = parseExtra({ gameInfo: { attendance: g.audience ?? box?.Attendance } }, '');
  return { match: toMatch(g, season, h), events: [], stats, box: a || b ? { home: boxPlayers(a), away: boxPlayers(b) } : undefined, odds: null, extra };
}
