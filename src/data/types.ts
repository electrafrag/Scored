export type Sport = 'football' | 'basketball' | 'f1' | 'motogp' | 'tennis';
export const SPORTS: { id: Sport; label: string }[] = [
  { id: 'football', label: 'Football' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'f1', label: 'Formula 1' },
  { id: 'motogp', label: 'MotoGP' },
  { id: 'tennis', label: 'Tennis' },
];

export type Team = { id: number | string; name: string; short?: string; logo?: string | null; espnId?: string; color?: string; alt?: string };
export type MatchStatus = 'scheduled' | 'live' | 'halftime' | 'finished';

export type Odds = {
  provider: string;
  home?: number | null;
  draw?: number | null;
  away?: number | null;
  spread?: string | null;
  overUnder?: number | null;
};

export type Match = {
  id: string;
  sport: Sport;
  feed: string; // espn path, e.g. soccer/eng.1
  league: string;
  leagueSlug?: string; // e.g. eng.1; 'all' when ESPN did not say which competition
  leagueLogo?: string | null;
  home: Team;
  away: Team;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  clock?: string | null;
  kickoff: number;
  venue?: string | null;
  off?: string | null; // postponed, cancelled, abandoned ...
  odds?: Odds | null;
  periods?: { label: string; home: number; away: number }[];
};

export type MatchEvent = {
  minute: string;
  type: 'goal' | 'penalty' | 'own-goal' | 'yellow' | 'red' | 'sub';
  side: 'home' | 'away';
  player: string;
  detail?: string;
};

export type LineupPlayer = {
  id?: string;
  name: string;
  number: string;
  pos: string;
  photo?: string | null;
  starter: boolean;
  subbedOut?: boolean;
  subbedIn?: boolean;
  goals?: number;
};
export type Lineup = { formation: string; players: LineupPlayer[] };
export type StatRow = { label: string; home: string; away: string };

export type BoxPlayer = {
  id: string;
  name: string;
  photo: string | null;
  number: string;
  pos: string;
  starter: boolean;
  played: boolean;
  stats: Record<string, string>; // MIN, PTS, REB, AST ...
};

export type MatchDetail = {
  match: Match;
  events: MatchEvent[];
  stats: StatRow[];
  homeLineup?: Lineup;
  awayLineup?: Lineup;
  box?: { home: BoxPlayer[]; away: BoxPlayer[] };
  odds?: Odds | null;
  extra: import('./matchExtra').Extra;
};

export type TableRow = {
  rank: number;
  team: Team;
  played: number;
  win: number;
  draw: number;
  lose: number;
  gf: number;
  ga: number;
  points: number;
  form: string;
  description: string;
};
export type TableGroup = { name: string; rows: TableRow[] };

export type Fetched<T> = { data: T; at: number; stale: boolean; season?: number };

export type NewsItem = { title: string; summary: string; url: string; image?: string | null; published: number; source: string; category?: string };
