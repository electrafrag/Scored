import { cached, peek } from './cache';
import { getJson } from './http';
import { readJson, writeJson } from './storage';
import { offline } from './offline';
import { BASKETBALL_LEAGUES, LeagueInfo, TOP_FOOTBALL, leagueDirectory } from './leagues';
import type { BoxPlayer, Lineup, LineupPlayer, Match, MatchDetail, MatchEvent, MatchStatus, NewsItem, Odds, Sport, StatRow } from './types';

const BASE = 'https://site.api.espn.com/apis/site/v2/sports';

type Feed = { sport: Sport; slug: string; name: string; logo?: string | null };
const pathOf = (f: Feed) => `${f.sport === 'basketball' ? 'basketball' : 'soccer'}/${f.slug}`;

const two = (n: number) => String(n).padStart(2, '0');
import { parseExtra } from './matchExtra';
import { EL_FEED, elDay, elMatch } from './euroleague';

const ym = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}`;

function americanToDecimal(v: number): number | null {
  if (v > 0) return Math.round((1 + v / 100) * 100) / 100;
  if (v < 0) return Math.round((1 + 100 / -v) * 100) / 100;
  return null;
}
function money(o: any): number | null {
  if (!o) return null;
  const n = Number(o.moneyLine);
  return Number.isFinite(n) && n !== 0 ? americanToDecimal(n) : null;
}
function parseOdds(od: any): Odds | null {
  if (!od) return null;
  const home = money(od.homeTeamOdds);
  const away = money(od.awayTeamOdds);
  const draw = money(od.drawOdds);
  const ou = Number(od.overUnder);
  const o: Odds = {
    provider: od.provider?.name || 'Bookmaker',
    home,
    away,
    draw,
    spread: od.details || null,
    overUnder: Number.isFinite(ou) && ou !== 0 ? ou : null,
  };
  return home || away || draw || o.spread || o.overUnder ? o : null;
}

const OFF: [RegExp, string][] = [
  [/POSTPONED/i, 'Postp.'],
  [/CANCEL/i, 'Canc.'],
  [/ABANDON/i, 'Aband.'],
  [/SUSPEND/i, 'Susp.'],
  [/DELAY/i, 'Delayed'],
];

/** ESPN gives club colours as bare hex. */
const hexColor = (v: any) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? `#${v}` : undefined);

function parseMatch(feed: Feed, ev: any): Match | null {
  const comp = ev?.competitions?.[0];
  const cs: any[] = comp?.competitors ?? [];
  const h = cs.find((c) => c.homeAway === 'home');
  const a = cs.find((c) => c.homeAway === 'away');
  if (!h || !a || !Number.isFinite(Date.parse(ev.date))) return null;
  const type = ev.status?.type ?? comp.status?.type ?? {};
  const off = OFF.find(([re]) => re.test(type.name ?? ''))?.[1] ?? null;
  const notPlayed = off === 'Postp.' || off === 'Canc.';
  const status: MatchStatus =
    notPlayed || type.state === 'pre'
      ? 'scheduled'
      : type.state === 'post'
        ? 'finished'
        : /HALF_?TIME|STATUS_HALFTIME/i.test(type.name ?? '')
          ? 'halftime'
          : 'live';
  const team = (c: any) => ({
    id: c.team?.id ?? c.id,
    espnId: String(c.team?.id ?? c.id),
    name: c.team?.displayName || c.team?.name || 'Team',
    // the basketball match summary has no short name: use the nickname, or the school for college sides
    short: c.team?.shortDisplayName || (feed.sport === 'basketball' ? (/college/.test(feed.slug) ? c.team?.location : c.team?.name) : undefined) || undefined,
    logo: c.team?.logo ?? c.team?.logos?.[0]?.href ?? null,
    color: hexColor(c.team?.color),
    alt: hexColor(c.team?.alternateColor),
  });
  const num = (v: any) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  const score = (c: any) => (status === 'scheduled' ? null : num(c.score));
  const parts = feed.slug === 'mens-college-basketball' ? 2 : 4;
  const periods =
    feed.sport === 'basketball' && status !== 'scheduled'
      ? (h.linescores ?? []).map((l: any, i: number) => ({
          // men's college games are two halves, everything else four quarters
          label: i < parts ? `${parts === 2 ? 'H' : 'Q'}${i + 1}` : `OT${i - parts + 1}`,
          home: num(l.value ?? l.displayValue) ?? 0,
          away: num(a.linescores?.[i]?.value ?? a.linescores?.[i]?.displayValue) ?? 0,
        }))
      : undefined;
  return {
    id: String(ev.id),
    sport: feed.sport,
    feed: pathOf(feed),
    league: feed.name,
    leagueSlug: feed.slug,
    leagueLogo: feed.logo ?? null,
    home: team(h),
    away: team(a),
    homeScore: score(h),
    awayScore: score(a),
    status,
    off,
    clock: status === 'live' ? ev.status?.displayClock || type.shortDetail : null,
    kickoff: new Date(ev.date).getTime(),
    venue: comp?.venue?.fullName ?? null,
    odds: parseOdds(comp?.odds?.[0]),
    periods,
  };
}

const byKickoff = (a: Match, b: Match) => a.kickoff - b.kickoff;

async function fetchFeed(feed: Feed, query: string): Promise<Match[]> {
  const root = await getJson(`${BASE}/${pathOf(feed)}/scoreboard?${query}`, undefined, 20000);
  const logo = feed.logo ?? root?.leagues?.[0]?.logos?.[0]?.href ?? null;
  return (root?.events ?? []).map((e: any) => parseMatch({ ...feed, logo }, e)).filter(Boolean) as Match[];
}

async function manyFeeds(feeds: Feed[], query: string): Promise<Match[]> {
  const res = await Promise.allSettled(feeds.map((f) => fetchFeed(f, query)));
  if (res.length && res.every((r) => r.status === 'rejected')) throw (res[0] as PromiseRejectedResult).reason;
  return res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/** Every football match ESPN lists for a day: all leagues and cups, in one request. */
async function footballDay(day: string): Promise<Match[]> {
  const directory = leagueDirectory().catch(() => [] as LeagueInfo[]);
  let root: any;
  try {
    root = await getJson(`${BASE}/soccer/all/scoreboard?dates=${day}&limit=500`, undefined, 20000);
  } catch {
    // fall back to asking the main competitions one by one
    const known = await directory;
    const feeds = TOP_FOOTBALL.map((slug): Feed => {
      const info = known.find((l) => l.slug === slug);
      return { sport: 'football', slug, name: info?.name ?? slug, logo: info?.logo };
    });
    return manyFeeds(feeds, `dates=${day}`);
  }
  const byId = new Map((await directory).map((l) => [l.id, l]));
  return (root?.events ?? [])
    .map((e: any) => {
      // each event's uid carries the id of its competition: s:600~l:700~e:401878737
      const info = byId.get(/~l:(\d+)/.exec(e?.uid ?? '')?.[1] ?? '');
      const note = String(e?.competitions?.[0]?.altGameNote ?? '').split(',')[0];
      return parseMatch({ sport: 'football', slug: info?.slug ?? 'all', name: info?.name || note || 'Other matches', logo: info?.logo }, e);
    })
    .filter(Boolean) as Match[];
}

// Competitions that had nothing on a day are not asked again for ten minutes.
const quiet = new Map<string, number>();

async function basketballDay(day: string): Promise<Match[]> {
  const ask = BASKETBALL_LEAGUES.filter((l) => l.slug !== 'euroleague' && Date.now() - (quiet.get(`${l.slug}:${day}`) ?? 0) > 10 * 60_000);
  const res = await Promise.allSettled(
    ask.map(async (l) => {
      const college = /college/.test(l.slug) ? '&groups=50&limit=400' : '';
      const list = await fetchFeed({ sport: 'basketball', slug: l.slug, name: l.name }, `dates=${day}${college}`);
      if (!list.length) quiet.set(`${l.slug}:${day}`, Date.now());
      return list;
    }),
  );
  if (res.length && res.every((r) => r.status === 'rejected')) throw (res[0] as PromiseRejectedResult).reason;
  return res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

// ESPN files a match under its US Eastern date. East of America a night game belongs to the viewer's
// next day, so ask for every Eastern date their day touches and keep what kicks off inside it.
function espnDates(start: number, end: number): string[] {
  const at = (ms: number, hoursBehind: number) => new Date(ms - hoursBehind * 3600_000).toISOString().slice(0, 10).replace(/-/g, '');
  return [...new Set([at(start, 5), at(end - 1, 4)])];
}

type Day = { t: number; list?: Match[]; run?: Promise<Match[]> };
const days = new Map<string, Day>();
/** A day with a game on or about to start goes out of date quickly; any other day barely changes. */
const lasts = (list: Match[], now = Date.now()) =>
  list.some((m) => m.status === 'live' || m.status === 'halftime' || (m.status === 'scheduled' && !m.off && m.kickoff < now + 5 * 60_000 && m.kickoff > now - 4 * 3600_000))
    ? 25_000
    : 10 * 60_000;

/** Home and Scores ask for the same days: they share one download instead of making one each. */
function sharedDay(sport: 'football' | 'basketball', day: string, force: boolean): Promise<Match[]> {
  const key = `${sport}:${day}`;
  const hit = days.get(key);
  if (hit?.run) return hit.run;
  if (!force && hit?.list && Date.now() - hit.t < lasts(hit.list)) return Promise.resolve(hit.list);
  const run = (sport === 'basketball' ? basketballDay : footballDay)(day).then(
    (list) => {
      days.set(key, { t: Date.now(), list });
      if (days.size > 12) days.delete(days.keys().next().value!); // a day of football is a lot to hold
      return list;
    },
    (e) => {
      days.set(key, { t: hit?.t ?? 0, list: hit?.list });
      throw e;
    },
  );
  days.set(key, { t: hit?.t ?? 0, list: hit?.list, run });
  return run;
}

const savedKey = (sport: Sport) => `espn:today:${sport}`;

/**
 * Today's list from the last visit, to show while the real one loads. Anything that was still being
 * played, or should have started since, is left out so an old score never looks current.
 */
export async function savedMatches(sport: Sport): Promise<Match[] | null> {
  const s = await readJson<{ day: string; list: Match[] }>(savedKey(sport));
  if (!s || s.day !== new Date().toDateString()) return null;
  return s.list.filter((m) => m.status === 'finished' || (m.status === 'scheduled' && m.kickoff > Date.now()));
}

let lastSaved = 0;

/** All matches of a sport on the viewer's calendar day, in kick-off order. */
// a saved match that was being played must not look like it still is
const asSaved = (m: Match): Match => (m.status === 'live' || m.status === 'halftime' ? { ...m, status: 'live', clock: 'Saved' } : m);

export async function matchesFor(sport: Sport, date: Date, force = false): Promise<Match[]> {
  if (sport !== 'football' && sport !== 'basketball') return [];
  return offline(`espn:day:${sport}:${date.toDateString()}`, () => freshMatches(sport, date, force), (list) => list.map(asSaved));
}

async function freshMatches(sport: 'football' | 'basketball', date: Date, force: boolean): Promise<Match[]> {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
  const both = await Promise.all(espnDates(start, end).map((d) => sharedDay(sport, d, force)));
  // EuroLeague has its own feed; if it is unreachable the other competitions still show
  const europe = sport === 'basketball' ? await elDay(date).catch(() => [] as Match[]) : [];
  const found = new Map([...both.flat(), ...europe].map((m) => [m.id, m]));
  const list = [...found.values()].filter((m) => m.kickoff >= start && m.kickoff < end).sort(byKickoff);
  if (date.toDateString() === new Date().toDateString() && Date.now() - lastSaved > 2 * 60_000) {
    lastSaved = Date.now();
    setTimeout(() => void writeJson(savedKey(sport), { day: date.toDateString(), list }), 800);
  }
  return list;
}

/** Upcoming matches or recent results of one competition, a month at a time (ESPN rejects date ranges). */
export async function leagueMatches(slug: string, name: string, which: 'fixtures' | 'results'): Promise<Match[]> {
  const step = which === 'fixtures' ? 1 : -1;
  const info = (await leagueDirectory().catch(() => [] as LeagueInfo[])).find((l) => l.slug === slug);
  const feed: Feed = { sport: 'football', slug, name: info?.name ?? name, logo: info?.logo };
  const now = new Date();
  const month = (n: number) => fetchFeed(feed, `dates=${ym(new Date(now.getFullYear(), now.getMonth() + n * step, 1))}&limit=500`);
  const wanted = (m: Match) => (which === 'results' ? m.status === 'finished' : m.status !== 'finished' && m.kickoff > Date.now() - 4 * 3600_000);
  const found = new Map<string, Match>();
  let failed = 0;
  let last: unknown;
  for (const span of [[0, 1], [2, 3], [4, 5, 6]]) {
    const res = await Promise.allSettled(span.map(month));
    for (const r of res) {
      if (r.status === 'fulfilled') r.value.filter(wanted).forEach((m) => found.set(m.id, m));
      else {
        failed++;
        last = r.reason;
      }
    }
    if (found.size >= 10) break;
  }
  if (!found.size && failed) throw last;
  const out = [...found.values()].sort(byKickoff);
  return which === 'results' ? out.reverse().slice(0, 60) : out.slice(0, 60);
}

function eventType(text: string, scoring: boolean): MatchEvent['type'] | null {
  if (/own/i.test(text)) return 'own-goal';
  if (scoring && /penalty/i.test(text)) return 'penalty';
  if (scoring || /goal/i.test(text)) return 'goal';
  if (/yellow/i.test(text)) return 'yellow';
  if (/red/i.test(text)) return 'red';
  if (/substitution/i.test(text)) return 'sub';
  return null;
}

export function parseRoster(r: any): Lineup | undefined {
  const players: LineupPlayer[] = (r?.roster ?? []).map((p: any) => ({
    id: p.athlete?.id ? String(p.athlete.id) : undefined,
    name: p.athlete?.displayName ?? '',
    number: String(p.jersey ?? ''),
    pos: p.position?.abbreviation ?? '',
    photo: p.athlete?.headshot?.href ?? null,
    starter: !!p.starter,
    subbedOut: !!p.subbedOut,
    subbedIn: !!p.subbedIn,
    goals: Number((p.stats ?? []).find((s: any) => s.name === 'totalGoals')?.value) || 0,
  }));
  if (!players.some((p) => p.starter)) return undefined;
  return { formation: r.formation ?? '', players };
}

function parseBox(root: any, homeId: string): MatchDetail['box'] {
  const out: { home: BoxPlayer[]; away: BoxPlayer[] } = { home: [], away: [] };
  for (const t of root?.boxscore?.players ?? []) {
    const side = String(t.team?.id) === homeId ? out.home : out.away;
    const s = t.statistics?.[0];
    const names: string[] = s?.names ?? s?.labels ?? [];
    for (const a of s?.athletes ?? []) {
      const stats: Record<string, string> = {};
      names.forEach((n, i) => {
        if (a.stats?.[i] != null) stats[n] = String(a.stats[i]);
      });
      side.push({
        id: String(a.athlete?.id ?? ''),
        name: a.athlete?.displayName ?? '',
        photo: a.athlete?.headshot?.href ?? null,
        number: String(a.athlete?.jersey ?? ''),
        pos: a.athlete?.position?.abbreviation ?? '',
        starter: !!a.starter,
        played: !a.didNotPlay,
        stats,
      });
    }
  }
  return out.home.length || out.away.length ? out : undefined;
}

/** Everything about one match. Works for any competition, so it needs only the id and the feed path. */
export async function loadMatchDetail(id: string, feedPath: string): Promise<MatchDetail> {
  return offline(`espn:match:${id}`, () => freshDetail(id, feedPath), (d) => ({ ...d, match: asSaved(d.match) }));
}

async function freshDetail(id: string, feedPath: string): Promise<MatchDetail> {
  if (feedPath === EL_FEED) return elMatch(id);
  const [kind, slugInPath] = feedPath.split('/');
  const sport: Sport = kind === 'basketball' ? 'basketball' : 'football';
  const root = await getJson(`${BASE}/${feedPath}/summary?event=${id}`, undefined, 20000);
  const comp = root?.header?.competitions?.[0];
  if (!comp) throw new Error('Match not found');

  const slug: string = root.header.league?.slug ?? slugInPath;
  const info = sport === 'football' ? (await leagueDirectory().catch(() => [] as LeagueInfo[])).find((l) => l.slug === slug) : undefined;
  const name = info?.name ?? BASKETBALL_LEAGUES.find((l) => l.slug === slug)?.name ?? root.header.league?.name ?? '';
  const match = parseMatch(
    { sport, slug, name, logo: info?.logo },
    { id, date: comp.date, status: comp.status, competitions: [{ ...comp, venue: root.gameInfo?.venue }] },
  );
  if (!match) throw new Error('Match not found');
  const homeId = String(match.home.espnId);

  const events: MatchEvent[] = (comp.details ?? root.keyEvents ?? [])
    .map((d: any): MatchEvent | null => {
      const text = d.type?.text ?? '';
      const t = eventType(text, !!d.scoringPlay);
      if (!t || t === 'sub') return null;
      const teamId = String(d.team?.id ?? '');
      const player = d.athletesInvolved?.[0]?.displayName ?? d.participants?.[0]?.athlete?.displayName ?? '';
      return { minute: d.clock?.displayValue ?? '', type: t, side: teamId === homeId ? 'home' : 'away', player, detail: text };
    })
    .filter(Boolean) as MatchEvent[];

  let homeLineup: Lineup | undefined;
  let awayLineup: Lineup | undefined;
  for (const r of root.rosters ?? []) {
    const l = parseRoster(r);
    if (!l) continue;
    if (r.homeAway === 'home') homeLineup = l;
    else awayLineup = l;
  }

  const stats: StatRow[] = [];
  const teams: any[] = root.boxscore?.teams ?? [];
  const th = teams.find((t) => String(t.team?.id) === homeId) ?? teams.find((t) => t.homeAway === 'home') ?? teams[0];
  // the header sometimes leaves colours out; the box score repeats them
  for (const side of [match.home, match.away]) {
    const box = teams.find((t) => String(t.team?.id) === String(side.espnId))?.team;
    side.color ??= hexColor(box?.color);
    side.alt ??= hexColor(box?.alternateColor);
  }
  const ta = teams.find((t) => t !== th);
  if (th && ta) {
    for (const s of th.statistics ?? []) {
      const o = (ta.statistics ?? []).find((x: any) => x.name === s.name);
      if (o && s.displayValue != null) stats.push({ label: s.label || s.name, home: String(s.displayValue), away: String(o.displayValue) });
    }
  }
  const odds = parseOdds(root.pickcenter?.[0]) ?? match.odds ?? null;

  return { match, events, stats, homeLineup, awayLineup, box: sport === 'basketball' ? parseBox(root, homeId) : undefined, odds, extra: parseExtra(root, homeId) };
}

const NEWS: Record<Sport, string[]> = {
  football: ['soccer/eng.1', 'soccer/esp.1', 'soccer/ita.1', 'soccer/ger.1', 'soccer/uefa.champions'],
  basketball: ['basketball/nba'],
  f1: ['racing/f1'],
  motogp: [], // ESPN has no MotoGP news
  tennis: ['tennis/atp', 'tennis/wta'],
};

const CATEGORY: Record<string, string> = {
  'soccer/eng.1': 'Premier League', 'soccer/esp.1': 'La Liga', 'soccer/ita.1': 'Serie A', 'soccer/ger.1': 'Bundesliga', 'soccer/uefa.champions': 'Champions League',
  'basketball/nba': 'NBA', 'racing/f1': 'Formula 1', 'tennis/atp': 'ATP', 'tennis/wta': 'WTA',
};
const NEWS_TTL = 5 * 60_000;
const newsKey = (sport: Sport) => `espn:news:${sport}`;

/** Headlines saved from an earlier visit, possibly old. */
export const savedNews = (sport: Sport) => peek<NewsItem[]>(newsKey(sport));

/** Headlines, refetched once they are five minutes old or when `force` is set. */
export const newsFor = (sport: Sport, force = false) => cached(newsKey(sport), NEWS_TTL, () => fetchNews(sport), force);

async function fetchNews(sport: Sport): Promise<NewsItem[]> {
  if (!NEWS[sport].length) return [];
  const res = await Promise.allSettled(NEWS[sport].map((p) => getJson(`${BASE}/${p}/news?limit=30`)));
  if (res.every((r) => r.status === 'rejected')) throw (res[0] as PromiseRejectedResult).reason;
  const seen = new Set<string>(); // the same story arrives from several feeds, sometimes under two addresses
  const out: NewsItem[] = [];
  for (const [i, r] of res.entries()) {
    if (r.status !== 'fulfilled') continue;
    for (const a of r.value?.articles ?? []) {
      const url = a?.links?.web?.href;
      const title = String(a?.headline ?? '').trim();
      const slug = title.toLowerCase();
      if (!url || !title || seen.has(url) || seen.has(slug)) continue;
      seen.add(url).add(slug);
      out.push({
        title,
        summary: a.description ?? '',
        url,
        image: a.images?.[0]?.url ?? null,
        published: Date.parse(a.published) || 0,
        source: 'ESPN',
        category: CATEGORY[NEWS[sport][i]],
      });
    }
  }
  return out.sort((x, y) => y.published - x.published).slice(0, 120);
}
