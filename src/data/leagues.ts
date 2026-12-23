import { getJson } from './http';
import { readJson, writeJson } from './storage';

export type LeagueInfo = { id: string; slug: string; name: string; logo: string | null; hasStandings: boolean };

/** Shown first (after followed ones) wherever competitions are listed. */
export const TOP_FOOTBALL = [
  'uefa.champions', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.europa', 'uefa.europa.conf', 'gre.1', 'gre.cup',
  'eng.fa', 'eng.league_cup', 'esp.copa_del_rey', 'ita.coppa_italia', 'ger.dfb_pokal', 'fra.coupe_de_france',
  'por.1', 'ned.1', 'tur.1', 'usa.1', 'ksa.1',
];
export const TOP_BASKETBALL = ['nba', 'euroleague', 'wnba', 'mens-college-basketball'];

/** Every basketball competition ESPN lists; quiet ones simply return no games. */
export const BASKETBALL_LEAGUES: { slug: string; name: string }[] = [
  { slug: 'nba', name: 'NBA' },
  { slug: 'euroleague', name: 'EuroLeague' },
  { slug: 'wnba', name: 'WNBA' },
  { slug: 'mens-college-basketball', name: 'NCAA Men' },
  { slug: 'womens-college-basketball', name: 'NCAA Women' },
  { slug: 'nba-development', name: 'NBA G League' },
  { slug: 'acb', name: 'Liga ACB' },
  { slug: 'lba', name: 'Lega Basket Serie A' },
  { slug: 'lnb', name: 'LNB' },
  { slug: 'nbl', name: 'NBL' },
  { slug: 'nbb', name: 'NBB' },
  { slug: 'fiba', name: 'FIBA World Cup' },
  { slug: 'fiba-americas', name: 'FIBA Americas' },
  { slug: 'mens-olympics-basketball', name: 'Olympics Men' },
  { slug: 'womens-olympics-basketball', name: 'Olympics Women' },
  { slug: 'nba-summer-california', name: 'California Classic' },
  { slug: 'nba-summer-golden-state', name: 'Golden State Summer League' },
  { slug: 'nba-summer-las-vegas', name: 'Las Vegas Summer League' },
  { slug: 'nba-summer-orlando', name: 'Orlando Summer League' },
  { slug: 'nba-summer-sacramento', name: 'Sacramento Summer League' },
  { slug: 'nba-summer-utah', name: 'Salt Lake City Summer League' },
];

const SHORT: Record<string, string> = {
  'eng.1': 'Premier League', 'esp.1': 'La Liga', 'ita.1': 'Serie A', 'ger.1': 'Bundesliga', 'fra.1': 'Ligue 1',
  'uefa.champions': 'Champions League', 'uefa.europa': 'Europa League', 'gre.1': 'Super League Greece',
};

const KEY = 'leagues:v1';
const TTL = 7 * 86400000;
let mem: LeagueInfo[] | null = null;
let inflight: Promise<LeagueInfo[]> | null = null;

function parse(l: any): LeagueInfo {
  const logos: any[] = l.logos ?? [];
  const logo = (logos.find((x) => x.rel?.includes('dark')) ?? logos[0])?.href ?? (l.alternateId ? `https://a.espncdn.com/i/leaguelogos/soccer/500/${l.alternateId}.png` : null);
  return { id: String(l.id), slug: String(l.slug), name: SHORT[l.slug] ?? l.name ?? l.shortName, logo, hasStandings: !!l.hasStandings };
}

async function load(): Promise<LeagueInfo[]> {
  const saved = await readJson<{ t: number; v: LeagueInfo[] }>(KEY);
  if (saved?.v.length && Date.now() - saved.t < TTL) return (mem = saved.v);
  try {
    const j = await getJson('https://site.api.espn.com/apis/site/v2/leagues/dropdown?sport=soccer&limit=1000', undefined, 20000);
    const v: LeagueInfo[] = (j?.leagues ?? []).filter((l: any) => l?.id && l?.slug).map(parse);
    if (v.length) {
      void writeJson(KEY, { t: Date.now(), v });
      return (mem = v);
    }
  } catch (e) {
    if (!saved?.v.length) throw e;
  }
  return saved?.v ?? [];
}

/** All football competitions ESPN knows about (about 220), cached for a week. */
export function leagueDirectory(): Promise<LeagueInfo[]> {
  if (mem) return Promise.resolve(mem);
  if (!inflight) inflight = load().finally(() => (inflight = null));
  return inflight;
}

export async function clearLeagueCache() {
  mem = null;
  await writeJson(KEY, { t: 0, v: [] });
}
