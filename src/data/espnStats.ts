import { cached as fromCache, clearMemory } from './cache';
import { getJson } from './http';
import { clearLeagueCache } from './leagues';
import { clearPhotoCache } from './photos';
import { marketValue } from './lineupInfo';
import { AsyncStorage } from './storage';

const S = 'https://site.api.espn.com/apis';
const W = 'https://site.web.api.espn.com/apis';
const MIN = 60_000;

/** JSON GET through the shared cache. Stale disk data is returned if the network fails. */
const cached = <T = any>(url: string, ttl: number): Promise<T> => fromCache(`espn:${url}`, ttl, () => getJson<T>(url));

export const teamLogo = (id: string | number) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;

export type League = { slug: string; name: string; country: string; id?: number };
export const LEAGUES: League[] = [
  { id: 23, slug: 'eng.1', name: 'Premier League', country: 'England' },
  { id: 15, slug: 'esp.1', name: 'La Liga', country: 'Spain' },
  { id: 12, slug: 'ita.1', name: 'Serie A', country: 'Italy' },
  { id: 10, slug: 'ger.1', name: 'Bundesliga', country: 'Germany' },
  { id: 9, slug: 'fra.1', name: 'Ligue 1', country: 'France' },
  { id: 2, slug: 'uefa.champions', name: 'Champions League', country: 'Europe' },
  { id: 2310, slug: 'uefa.europa', name: 'Europa League', country: 'Europe' },
  { id: 98, slug: 'gre.1', name: 'Super League Greece', country: 'Greece' },
  { id: 11, slug: 'ned.1', name: 'Eredivisie', country: 'Netherlands' },
  { id: 14, slug: 'por.1', name: 'Primeira Liga', country: 'Portugal' },
];
export const leagueLogo = (slug: string) => { const id = LEAGUES.find((l) => l.slug === slug)?.id; return id ? `https://a.espncdn.com/i/leaguelogos/soccer/500/${id}.png` : null; };
export const leagueName = (slug: string) => LEAGUES.find((l) => l.slug === slug)?.name ?? slug;

const flat = (stats: any[] | undefined): Record<string, number> => {
  const o: Record<string, number> = {};
  for (const s of stats ?? []) if (s?.name) o[s.name] = Number(s.value);
  return o;
};

// ------------------------------------------------------------------ table
export type Row = { rank: number; id: string; name: string; short: string; logo: string; p: number; w: number; d: number; l: number; gf: number; ga: number; gd: number; pts: number; zone: string; zoneColor?: string };
export type Table = { title: string; season: string; groups: { name: string; rows: Row[] }[] };

export async function leagueTable(slug: string, season?: number): Promise<Table> {
  const j = await cached(`${S}/v2/sports/soccer/${slug}/standings${season ? `?season=${season}` : ''}`, season ? 24 * 60 * MIN : 10 * MIN);
  const groups = (j.children ?? []).map((c: any) => ({
    name: (j.children.length > 1 ? c.name : '') as string,
    rows: (c.standings?.entries ?? []).map((e: any, i: number): Row => {
      const st = flat(e.stats);
      return {
        rank: st.rank || i + 1,
        id: String(e.team?.id),
        name: e.team?.displayName ?? '',
        short: e.team?.shortDisplayName || e.team?.displayName || '',
        logo: e.team?.logos?.[0]?.href ?? teamLogo(e.team?.id),
        p: st.gamesPlayed ?? 0,
        w: st.wins ?? 0,
        d: st.ties ?? 0,
        l: st.losses ?? 0,
        gf: st.pointsFor ?? 0,
        ga: st.pointsAgainst ?? 0,
        gd: st.pointDifferential ?? 0,
        pts: st.points ?? 0,
        zone: e.note?.description ?? '',
        zoneColor: e.note?.color,
      };
    }).sort((a: Row, b: Row) => a.rank - b.rank), // ESPN does not always send rows in table order
  }));
  return { title: j.name ?? leagueName(slug), season: j.season?.displayName ?? '', groups: groups.filter((g: any) => g.rows.length) };
}

// -------------------------------------------------------------------- team
export type Side = { id: string; name: string; logo: string; score: number | null };
export type Fixture = { id: string; date: number; home: Side; away: Side; done: boolean; live: boolean; league: string; leagueSlug: string; venue?: string };
export type SquadMember = { photo?: string | null; id: string; name: string; number: string; pos: string; age: number | null; nation?: string; goals: number; assists: number; apps: number; value?: number; injury?: { status: string; detail: string; return?: string; reported?: string } };
export type TeamPage = { color?: string; alt?: string; id: string; name: string; logo: string; league: string; record?: string; standing?: string; venue?: string; squad: SquadMember[]; fixtures: Fixture[] };

const num = (v: any): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const scoreOf = (c: any): number | null => num(typeof c?.score === 'object' ? c.score?.value ?? c.score?.displayValue : c?.score);

function fixture(e: any): Fixture {
  const comp = e.competitions?.[0];
  const cs = comp?.competitors ?? [];
  const h = cs.find((c: any) => c.homeAway === 'home') ?? cs[0];
  const a = cs.find((c: any) => c.homeAway === 'away') ?? cs[1];
  const side = (c: any): Side => ({ id: String(c?.team?.id ?? ''), name: c?.team?.displayName ?? '', logo: c?.team?.logos?.[0]?.href ?? c?.team?.logo ?? teamLogo(c?.team?.id), score: scoreOf(c) });
  const type = comp?.status?.type ?? e.status?.type ?? {};
  return {
    id: String(e.id),
    date: Date.parse(e.date),
    home: side(h),
    away: side(a),
    done: !!type.completed,
    live: type.state === 'in',
    league: e.league?.name ?? e.league?.abbreviation ?? '',
    leagueSlug: e.league?.slug ?? 'all',
    venue: comp?.venue?.fullName,
  };
}

/** A club or national team. `slug` is the competition it was opened from; the squad comes from its home league. */
export async function teamPage(slug: string, id: string): Promise<TeamPage> {
  const all = `${S}/site/v2/sports/soccer/all/teams/${id}`;
  const [info, past, next] = await Promise.all([
    cached(all, 60 * MIN),
    cached(`${all}/schedule`, 10 * MIN).catch(() => null),
    cached(`${all}/schedule?fixture=true`, 10 * MIN).catch(() => null),
  ]);
  const t = info.team ?? {};
  const home: string = t.defaultLeague?.slug ?? slug;
  let roster: any = null;
  for (const league of [...new Set([home, slug])]) {
    if (!league || league === 'all') continue;
    roster = await cached(`${S}/site/v2/sports/soccer/${league}/teams/${id}/roster`, 30 * MIN).catch(() => null);
    if (roster?.athletes?.length) break;
  }
  const squad: SquadMember[] = (roster?.athletes ?? []).flatMap((a: any) => (a.items ? a.items : [a])).map((a: any): SquadMember => {
    const st: Record<string, number> = {};
    for (const c of a.statistics?.splits?.categories ?? []) Object.assign(st, flat(c.stats));
    const inj = a.injuries?.[0];
    return {
      id: String(a.id),
      photo: a.headshot?.href ?? null,
      name: a.displayName ?? a.fullName,
      number: String(a.jersey ?? ''),
      pos: a.position?.abbreviation ?? '',
      value: marketValue(a.displayName ?? '', a.dateOfBirth),
      age: num(a.age),
      nation: a.citizenship,
      goals: st.totalGoals ?? 0,
      assists: st.goalAssists ?? 0,
      apps: st.appearances ?? 0,
      injury: inj ? { status: inj.status ?? inj.type?.description ?? 'Injured', detail: inj.details?.type ?? inj.longComment ?? inj.shortComment ?? '', return: inj.details?.returnDate, reported: inj.date } : undefined,
    };
  });
  const byId = new Map<string, Fixture>();
  for (const e of [...(past?.events ?? []), ...(next?.events ?? [])]) {
    const f = fixture(e);
    byId.set(f.id, f);
  }
  const fixtures = [...byId.values()].sort((x, y) => x.date - y.date);
  const rec = flat(t.record?.items?.[0]?.stats);
  // ESPN's "coach" field lists past managers in no useful order, so no manager is shown.
  return {
    id: String(id),
    name: t.displayName ?? '',
    logo: t.logos?.[0]?.href ?? teamLogo(id),
    league: home,
    record: t.record?.items?.[0]?.stats ? `${rec.wins ?? 0}W  ${rec.ties ?? 0}D  ${rec.losses ?? 0}L` : undefined,
    standing: t.standingSummary,
    // from a home league game: friendlies are often played at neutral grounds
    venue: fixtures.find((f) => f.venue && f.home.id === String(id) && f.leagueSlug === home)?.venue,
    squad,
    fixtures,
    color: /^[0-9a-f]{6}$/i.test(t.color ?? '') ? `#${t.color}` : undefined,
    alt: /^[0-9a-f]{6}$/i.test(t.alternateColor ?? '') ? `#${t.alternateColor}` : undefined,
  };
}

// ------------------------------------------------------------------ player
export type StatSplit = { label: string; stats: { name: string; label: string; display: string; value: number }[] };
export type GameLine = { id: string; date: string; opp: string; oppLogo?: string; home: boolean; result: string; score: string; league: string; stats: Record<string, number> };
export type PlayerPage = {
  id: string; name: string; jersey?: string; position?: string; team?: { id: string; name: string; logo: string; slug: string };
  sport: 'football' | 'basketball'; age?: number | null; height?: string; weight?: string; nation?: string; born?: string; birthPlace?: string; photo: string | null;
  value?: number; splits: StatSplit[]; games: GameLine[]; gameLabels: { name: string; label: string }[]; history: { id: string; name: string; logo: string; seasons: string; current: boolean }[];
};

const splitRank = (label: string) =>
  /Nations League|World Cup|Friendl|Qualif|\bEuro\b|European Championship|Copa Am|Africa Cup|Asian Cup|Gold Cup|Olympic/i.test(label) ? 2 : /Champions|Europa|Conference|Cup|Copa|Coppa|Pokal|Coupe|Shield|Trophy/i.test(label) ? 1 : 0;

export async function playerPage(id: string, sport: 'football' | 'basketball' = 'football', league = 'nba'): Promise<PlayerPage> {
  const base = sport === 'basketball' ? `${W}/common/v3/sports/basketball/${league}/athletes/${id}` : `${W}/common/v3/sports/soccer/athletes/${id}`;
  const [a, ov, gl, bio] = await Promise.all([
    cached(base, 60 * MIN),
    cached(`${base}/overview`, 30 * MIN).catch(() => null),
    cached(`${base}/gamelog`, 30 * MIN).catch(() => null),
    cached(`${base}/bio`, 24 * 60 * MIN).catch(() => null),
  ]);
  const at = a.athlete ?? {};
  const names: string[] = ov?.statistics?.names ?? [];
  const labels: string[] = ov?.statistics?.labels ?? [];
  const display: string[] = ov?.statistics?.displayNames ?? [];
  const splits: StatSplit[] = (ov?.statistics?.splits ?? []).map((s: any) => ({
    label: s.displayName,
    stats: (s.stats ?? []).map((v: string, i: number) => ({ name: names[i], label: labels[i], display: display[i] ?? labels[i], value: Number(v) })),
  }));
  if (sport === 'football') splits.sort((a, b) => splitRank(a.label) - splitRank(b.label));

  const gNames: string[] = gl?.names ?? [];
  const gLabels = gNames.map((n, i) => ({ name: n, label: gl?.labels?.[i] ?? n }));
  const games: GameLine[] = [];
  for (const stype of gl?.seasonTypes ?? []) {
    for (const cat of stype.categories ?? []) {
      for (const ev of cat.events ?? []) {
        const meta = gl.events?.[ev.eventId];
        if (!meta) continue;
        const stats: Record<string, number> = {};
        (ev.stats ?? []).forEach((v: string, i: number) => {
          // values such as "8-15" are not single numbers and cannot be charted
          if (v !== '' && Number.isFinite(Number(v))) stats[gNames[i]] = Number(v);
        });
        games.push({
          id: String(ev.eventId),
          date: meta.gameDate,
          opp: meta.opponent?.displayName ?? '',
          oppLogo: meta.opponent?.logo ?? (sport === 'football' && meta.opponent?.id ? teamLogo(meta.opponent.id) : undefined),
          home: meta.atVs === 'vs',
          result: meta.gameResult ?? '',
          score: meta.score ?? '',
          league: meta.leagueAbbreviation ?? '',
          stats,
        });
      }
    }
  }
  games.sort((x, y) => (x.date < y.date ? 1 : -1));
  const tm = at.team;
  return {
    id: String(id),
    sport,
    name: at.displayName ?? at.fullName ?? 'Player',
    jersey: at.jersey,
    position: at.position?.displayName,
    team: tm ? { id: String(tm.id), name: tm.displayName, logo: tm.logos?.[0]?.href ?? (sport === 'football' ? teamLogo(tm.id) : ''), slug: 'all' } : undefined,
    age: num(at.age),
    value: sport === 'football' ? marketValue(at.displayName ?? at.fullName ?? '', at.dateOfBirth ?? at.displayDOB) : undefined,
    height: at.displayHeight,
    weight: at.displayWeight,
    nation: at.citizenship,
    born: at.displayDOB ?? (at.dateOfBirth ? new Date(at.dateOfBirth).toDateString() : undefined),
    birthPlace: [at.birthPlace?.city, at.birthPlace?.country].filter(Boolean).join(', '),
    photo: at.headshot?.href ?? null,
    splits,
    games,
    gameLabels: gLabels,
    history: (bio?.teamHistory ?? []).map((h: any) => ({ id: String(h.id), name: h.displayName, logo: h.logo, seasons: h.seasons, current: !!h.isActive && /CURRENT/i.test(h.seasons ?? '') })),
  };
}

// ------------------------------------------------------------------ search
export type Hit = { kind: 'player' | 'team'; sport: 'football' | 'basketball'; id: string; name: string; sub: string; league?: string; logo: string | null };

function playerHit(i: any): Hit {
  const sport = i.sport === 'basketball' ? 'basketball' : 'football';
  return { kind: 'player', sport, id: String(i.id), name: i.displayName, sub: i.label ?? '', league: sport === 'basketball' ? String(i.league ?? 'nba').toLowerCase() : undefined, logo: i.headshot?.href ?? null };
}

export async function espnSearch(q: string): Promise<Hit[]> {
  const enc = encodeURIComponent(q.trim());
  const [pl, tm] = await Promise.allSettled([
    cached(`${W}/common/v3/search?query=${enc}&limit=20&type=player`, 60 * MIN),
    cached(`${W}/common/v3/search?query=${enc}&limit=10&type=team`, 60 * MIN),
  ]);
  if (pl.status === 'rejected' && tm.status === 'rejected') throw pl.reason;
  const out: Hit[] = [];
  if (tm.status === 'fulfilled')
    for (const i of tm.value.items ?? [])
      if (i.sport === 'soccer') {
        const league = String(i.defaultLeagueSlug ?? i.league ?? '').toLowerCase();
        out.push({ kind: 'team', sport: 'football', id: String(i.id), name: i.displayName, sub: i.label ?? '', league: league.includes('.') ? league : 'all', logo: teamLogo(i.id) });
      }
  if (pl.status === 'fulfilled')
    for (const i of pl.value.items ?? []) if (i.sport === 'soccer' || i.sport === 'basketball') out.push(playerHit(i));
  return out;
}

export const FEATURED_PLAYERS = {
  football: ['Erling Haaland', 'Mohamed Salah', 'Lamine Yamal', 'Kylian Mbappe', 'Harry Kane', 'Jude Bellingham', 'Vinicius Junior', 'Bukayo Saka'],
  basketball: ['LeBron James', 'Stephen Curry', 'Nikola Jokic', 'Giannis Antetokounmpo', 'Luka Doncic', 'Shai Gilgeous-Alexander', 'Victor Wembanyama', 'Kevin Durant'],
};
// the finished list is kept for a day, instead of parsing one search result per player each launch
export const featuredPlayers = (sport: 'football' | 'basketball' = 'football') => fromCache<Hit[]>(`espn:featured:${sport}`, 24 * 60 * MIN, () => loadFeatured(sport));

async function loadFeatured(sport: 'football' | 'basketball'): Promise<Hit[]> {
  const res = await Promise.allSettled(FEATURED_PLAYERS[sport].map((n) => cached(`${W}/common/v3/search?query=${encodeURIComponent(n)}&limit=3&type=player`, 24 * 60 * MIN)));
  const out: Hit[] = [];
  res.forEach((r) => {
    if (r.status !== 'fulfilled') return;
    const i = (r.value.items ?? []).find((x: any) => x.sport === (sport === 'football' ? 'soccer' : 'basketball'));
    if (i) out.push(playerHit(i));
  });
  if (!out.length) throw new Error('Could not load players'); // so an empty list is never saved
  return out;
}

type Popular = { id: string; name: string; logo: string; league: string };
export const popularTeams = () => fromCache<Popular[]>('espn:popular-teams', 24 * 60 * MIN, loadPopular);

async function loadPopular(): Promise<Popular[]> {
  const slugs = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'];
  const res = await Promise.allSettled(slugs.map((s) => leagueTable(s)));
  const out: { id: string; name: string; logo: string; league: string }[] = [];
  res.forEach((r, i) => {
    if (r.status === 'fulfilled') for (const row of r.value.groups[0]?.rows.slice(0, 4) ?? []) out.push({ id: row.id, name: row.name, logo: row.logo, league: slugs[i] });
  });
  if (!out.length) throw new Error('Could not load teams');
  return out;
}


export type Leader = { id: string; name: string; teamId: string; value: number; apps: number; pos?: string };
export type Leaders = { list: Leader[]; total: number };
/**
 * League top scorers or assist leaders from ESPN's core API. Each name needs its own request,
 * so only the first `count` rows are resolved and the screen asks for more.
 */
export async function leagueLeaders(slug: string, cat: 'goalsLeaders' | 'assistsLeaders', count: number): Promise<Leaders> {
  const now = new Date();
  const y = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  let root: any = null;
  for (const yr of [y, y - 1]) {
    try {
      const r = await cached(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${slug}/seasons/${yr}/types/1/leaders?limit=200`, 15 * MIN);
      if (r?.categories?.some((c: any) => c.leaders?.length)) { root = r; break; }
    } catch {}
  }
  if (!root) throw new Error('No scorer data for this competition.');
  const idOf = (ref: string | undefined, key: string) => ref?.match(new RegExp(`/${key}/(\\d+)`))?.[1] ?? '';
  const all: any[] = root.categories.find((c: any) => c.name === cat)?.leaders ?? [];
  const one = async (l: any): Promise<Leader> => {
    const id = idOf(l.athlete?.$ref, 'athletes');
    let name = `Player ${id}`; let pos: string | undefined;
    try {
      const a = await cached(String(l.athlete.$ref).replace('http://', 'https://'), 24 * 60 * MIN);
      name = a?.displayName ?? a?.fullName ?? name; pos = a?.position?.abbreviation;
    } catch {}
    const apps = Number(String(l.displayValue).match(/Matches: (\d+)/)?.[1] ?? 0);
    return { id, name, teamId: idOf(l.team?.$ref, 'teams'), value: Number(l.value), apps, pos };
  };
  const list: Leader[] = [];
  const wanted = all.slice(0, count);
  for (let i = 0; i < wanted.length; i += 10) list.push(...(await Promise.all(wanted.slice(i, i + 10).map(one))));
  return { list, total: all.length };
}

export async function clearEspnCache() {
  clearMemory();
  await clearPhotoCache();
  await clearLeagueCache();
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('espn:'));
  await AsyncStorage.multiRemove(keys);
}
