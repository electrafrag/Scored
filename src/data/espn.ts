import { getJson } from './http';
import type { Lineup, LineupPlayer, Match, MatchDetail, MatchEvent, MatchStatus, NewsItem, Odds, Sport, StatRow } from './types';

const BASE = 'https://site.api.espn.com/apis/site/v2/sports';

type Feed = { sport: Sport; path: string; name: string };
export const FEEDS: Feed[] = [
  { sport: 'football', path: 'soccer/uefa.champions', name: 'Champions League' },
  { sport: 'football', path: 'soccer/uefa.europa', name: 'Europa League' },
  { sport: 'football', path: 'soccer/eng.1', name: 'Premier League' },
  { sport: 'football', path: 'soccer/esp.1', name: 'La Liga' },
  { sport: 'football', path: 'soccer/ita.1', name: 'Serie A' },
  { sport: 'football', path: 'soccer/ger.1', name: 'Bundesliga' },
  { sport: 'football', path: 'soccer/fra.1', name: 'Ligue 1' },
  { sport: 'football', path: 'soccer/gre.1', name: 'Super League Greece' },
  { sport: 'basketball', path: 'basketball/nba', name: 'NBA' },
];

const ymd = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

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
function parseOdds(comp: any): Odds | null {
  const od = comp?.odds?.[0];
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
    overUnder: Number.isFinite(ou) ? ou : null,
  };
  return home || away || draw || o.spread || o.overUnder ? o : null;
}

function parseMatch(feed: Feed, ev: any, leagueLogo: string | null): Match | null {
  const comp = ev?.competitions?.[0];
  const cs: any[] = comp?.competitors ?? [];
  const h = cs.find((c) => c.homeAway === 'home');
  const a = cs.find((c) => c.homeAway === 'away');
  if (!h || !a) return null;
  const type = ev.status?.type ?? {};
  const status: MatchStatus =
    type.state === 'pre'
      ? 'scheduled'
      : type.state === 'post'
        ? 'finished'
        : /HALF/i.test(type.name ?? '')
          ? 'halftime'
          : 'live';
  const team = (c: any) => ({
    id: c.team?.id,
    espnId: String(c.team?.id),
    name: c.team?.displayName || c.team?.name || 'Team',
    logo: c.team?.logo || null,
  });
  const score = (c: any) => (status === 'scheduled' ? null : Number.isFinite(Number(c.score)) ? Number(c.score) : null);
  const periods =
    feed.sport === 'basketball' && status !== 'scheduled'
      ? (h.linescores ?? []).map((l: any, i: number) => ({
          label: i < 4 ? `Q${i + 1}` : `OT${i - 3}`,
          home: Number(l.value ?? 0),
          away: Number(a.linescores?.[i]?.value ?? 0),
        }))
      : undefined;
  return {
    id: String(ev.id),
    sport: feed.sport,
    feed: feed.path,
    league: feed.name,
    leagueLogo,
    home: team(h),
    away: team(a),
    homeScore: score(h),
    awayScore: score(a),
    status,
    clock: status === 'live' ? ev.status?.displayClock || type.shortDetail : null,
    kickoff: new Date(ev.date).getTime(),
    venue: comp?.venue?.fullName ?? null,
    odds: parseOdds(comp),
    periods,
  };
}

async function fetchFeed(feed: Feed, date: Date): Promise<Match[]> {
  const root = await getJson(`${BASE}/${feed.path}/scoreboard?dates=${ymd(date)}`);
  const logo = root?.leagues?.[0]?.logos?.[0]?.href ?? null;
  return (root?.events ?? []).map((e: any) => parseMatch(feed, e, logo)).filter(Boolean) as Match[];
}

/** Scoreboard for a sport on a day. Throws only if every feed fails. */
export async function matchesFor(sport: Sport, date: Date): Promise<Match[]> {
  const feeds = FEEDS.filter((f) => f.sport === sport);
  const res = await Promise.allSettled(feeds.map((f) => fetchFeed(f, date)));
  if (res.length && res.every((r) => r.status === 'rejected')) throw (res[0] as PromiseRejectedResult).reason;
  const order = new Map(feeds.map((f, i) => [f.name, i]));
  return res
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .sort((x, y) => (order.get(x.league)! - order.get(y.league)!) || x.kickoff - y.kickoff);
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

function parseRoster(r: any): Lineup | undefined {
  const players: LineupPlayer[] = (r?.roster ?? []).map((p: any) => ({
    name: p.athlete?.displayName ?? '',
    number: String(p.jersey ?? ''),
    pos: p.position?.abbreviation ?? '',
    photo: p.athlete?.headshot?.href ?? null,
    starter: !!p.starter,
    subbedOut: !!p.subbedOut,
    subbedIn: !!p.subbedIn,
  }));
  if (!players.some((p) => p.starter)) return undefined;
  return { formation: r.formation ?? '', players };
}

export async function matchDetail(m: Match): Promise<MatchDetail> {
  const root = await getJson(`${BASE}/${m.feed}/summary?event=${m.id}`);
  const comp = root?.header?.competitions?.[0];
  const homeId = String(m.home.espnId);
  const events: MatchEvent[] = (comp?.details ?? root?.keyEvents ?? [])
    .map((d: any): MatchEvent | null => {
      const text = d.type?.text ?? '';
      const t = eventType(text, !!d.scoringPlay);
      if (!t || t === 'sub') return null;
      const teamId = String(d.team?.id ?? '');
      const player = d.athletesInvolved?.[0]?.displayName ?? d.participants?.[0]?.athlete?.displayName ?? '';
      return {
        minute: d.clock?.displayValue ?? '',
        type: t,
        side: teamId === homeId ? 'home' : 'away',
        player,
        detail: text,
      };
    })
    .filter(Boolean) as MatchEvent[];

  let homeLineup: Lineup | undefined;
  let awayLineup: Lineup | undefined;
  for (const r of root?.rosters ?? []) {
    const l = parseRoster(r);
    if (!l) continue;
    if (r.homeAway === 'home') homeLineup = l;
    else awayLineup = l;
  }

  const stats: StatRow[] = [];
  const teams: any[] = root?.boxscore?.teams ?? [];
  const th = teams.find((t) => t.homeAway === 'home') ?? teams[0];
  const ta = teams.find((t) => t.homeAway === 'away') ?? teams[1];
  if (th && ta) {
    for (const s of th.statistics ?? []) {
      const o = (ta.statistics ?? []).find((x: any) => x.name === s.name);
      if (o && s.displayValue != null) stats.push({ label: s.label || s.name, home: String(s.displayValue), away: String(o.displayValue) });
    }
  }
  const pickcenter = root?.pickcenter?.[0] ?? null;
  const odds: Odds | null = pickcenter
    ? {
        provider: pickcenter.provider?.name || 'Bookmaker',
        home: money(pickcenter.homeTeamOdds),
        away: money(pickcenter.awayTeamOdds),
        draw: money(pickcenter.drawOdds),
        spread: pickcenter.details ?? null,
        overUnder: Number.isFinite(Number(pickcenter.overUnder)) ? Number(pickcenter.overUnder) : null,
      }
    : m.odds ?? null;

  // refresh the live score/status from the summary header when available
  let match = m;
  const cs: any[] = comp?.competitors ?? [];
  const hh = cs.find((c) => c.homeAway === 'home');
  const aa = cs.find((c) => c.homeAway === 'away');
  if (hh && aa && m.status !== 'scheduled') {
    match = { ...m, homeScore: Number(hh.score), awayScore: Number(aa.score) };
  }
  return { match, events, stats, homeLineup, awayLineup, headToHead: [], odds };
}

const NEWS: Record<Sport, string[]> = {
  football: ['soccer/eng.1', 'soccer/esp.1', 'soccer/ita.1', 'soccer/ger.1', 'soccer/uefa.champions'],
  basketball: ['basketball/nba'],
  f1: ['racing/f1'],
};

export async function newsFor(sport: Sport): Promise<NewsItem[]> {
  const res = await Promise.allSettled(NEWS[sport].map((p) => getJson(`${BASE}/${p}/news?limit=15`)));
  if (res.every((r) => r.status === 'rejected')) throw (res[0] as PromiseRejectedResult).reason;
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const r of res) {
    if (r.status !== 'fulfilled') continue;
    for (const a of r.value?.articles ?? []) {
      const url = a?.links?.web?.href;
      if (!url || !a.headline || seen.has(url)) continue;
      seen.add(url);
      out.push({
        title: a.headline,
        summary: a.description ?? '',
        url,
        image: a.images?.[0]?.url ?? null,
        published: Date.parse(a.published) || 0,
        source: 'ESPN',
      });
    }
  }
  return out.sort((x, y) => y.published - x.published).slice(0, 40);
}

/** All matches of one competition between two dates (inclusive), newest data from the public scoreboard. */
export async function leagueWindow(slug: string, name: string, from: Date, to: Date): Promise<Match[]> {
  const feed: Feed = { sport: 'football', path: `soccer/${slug}`, name };
  // ESPN rejects date ranges (HTTP 400), so ask one day at a time, in parallel.
  const days: Date[] = [];
  for (let t = from.getTime(); t <= to.getTime(); t += 86400000) days.push(new Date(t));
  const res = await Promise.allSettled(days.map((d) => getJson(`${BASE}/${feed.path}/scoreboard?dates=${ymd(d)}`)));
  const ok = res.filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled').map((r) => r.value);
  if (!ok.length) throw new Error('Could not reach ESPN. Check your connection.');
  const seen = new Set<string>();
  const out: Match[] = [];
  for (const root of ok) {
    const logo = root?.leagues?.[0]?.logos?.[0]?.href ?? null;
    for (const e of root?.events ?? []) {
      const m = parseMatch(feed, e, logo);
      if (m && !seen.has(String(m.id))) { seen.add(String(m.id)); out.push(m); }
    }
  }
  return out.sort((a, b) => a.kickoff - b.kickoff);
}
