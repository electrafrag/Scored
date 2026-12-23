import { TOP_BASKETBALL, TOP_FOOTBALL } from './leagues';
import type { Match, Sport } from './types';
import type { FavTeam } from '@/state/store';

export type Group = {
  key: string;
  title: string;
  slug?: string;
  sport: Sport;
  logo?: string | null;
  items: Match[];
  followed: boolean; // the competition is followed
  mine: boolean; // a followed team plays in it
  top: boolean; // one of the big ones
  live: number;
};

export const isLive = (m: Match) => m.status === 'live' || m.status === 'halftime';

export function followsTeam(m: Match, teams: FavTeam[]) {
  return teams.some((t) =>
    [m.home, m.away].some((side) => (t.source === 'espn' && m.sport === 'football' && String(t.id) === side.espnId) || t.name.toLowerCase() === side.name.toLowerCase()),
  );
}

/** Group by competition: followed first, then those with a followed team, then the big ones, then everything else A-Z. */
export function groupMatches(matches: Match[], favLeagues: string[], favTeams: FavTeam[]): Group[] {
  const map = new Map<string, Group>();
  for (const m of matches) {
    const slug = m.leagueSlug && m.leagueSlug !== 'all' ? m.leagueSlug : undefined;
    const key = `${m.sport}:${slug ?? m.league}`;
    let g = map.get(key);
    if (!g) {
      const top = m.sport === 'basketball' ? TOP_BASKETBALL : TOP_FOOTBALL;
      g = { key, title: m.league, slug, sport: m.sport, logo: m.leagueLogo ?? null, items: [], followed: !!slug && favLeagues.includes(slug), mine: false, top: !!slug && top.includes(slug), live: 0 };
      map.set(key, g);
    }
    g.items.push(m);
    if (isLive(m)) g.live++;
    if (followsTeam(m, favTeams)) g.mine = true;
  }
  const rank = (g: Group) => (g.followed ? 0 : g.mine ? 1 : g.top ? 2 : 3);
  const pos = (g: Group) => {
    const i = (g.sport === 'basketball' ? TOP_BASKETBALL : TOP_FOOTBALL).indexOf(g.slug ?? '');
    return i < 0 ? 999 : i;
  };
  return [...map.values()].sort((a, b) => rank(a) - rank(b) || pos(a) - pos(b) || a.title.localeCompare(b.title));
}
