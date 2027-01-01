import { cached } from './cache';
import { getJson } from './http';
import type { Side } from './matchExtra';
import type { StatRow } from './types';

/** ESPN's ball-by-ball record of a match. It covers the big leagues and cups; others get an empty list. */
const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';
const MIN = 60_000;

/** One touch: side, player id, and the place. x runs 0 to 100 towards the goal that side attacks; y is 100 on its left wing. */
export type Touch = [side: 0 | 1, player: string, x: number, y: number];

// what a player does with the ball; fouls, offsides and the ball going out are not touches
const TOUCH = /^(pass|cross|ball touch|clear|take on|tackle|interception|aerial|blocked pass|free kick|throw in|goal kick|dispossessed|save|claim|smother|punch|keeper sweeper|shield ball opp|shot|goal|penalty)/i;
const idIn = (ref: unknown, key: string) => new RegExp(`/${key}/(\\d+)`).exec(String(ref ?? ''))?.[1];

export function readTouch(p: any, homeId: string): Touch | null {
  if (!TOUCH.test(p?.type?.text ?? '') || typeof p.fieldPositionX !== 'number' || typeof p.fieldPositionY !== 'number') return null;
  if (p.shootout || p.period?.number === 5) return null;
  const team = idIn(p.team?.$ref, 'teams');
  const player = idIn(p.participants?.[0]?.athlete?.$ref, 'athletes');
  return team && player ? [team === homeId ? 0 : 1, player, p.fieldPositionX, p.fieldPositionY] : null;
}

/** About 1,400 events a match, 150 kB to download, so it is only asked for when a map is on screen. */
export const matchTouches = (league: string, event: string, homeId: string, over: boolean): Promise<Touch[]> =>
  cached(`espn:touches:${event}${over ? '' : ':live'}`, over ? 7 * 24 * 60 * MIN : MIN, async () => {
    const page = (n: number) => getJson(`${CORE}/${league}/events/${event}/competitions/${event}/plays?limit=1000&page=${n}`, undefined, 25000);
    const first = await page(1);
    const more = await Promise.all(Array.from({ length: Math.min(4, Number(first?.pageCount) || 1) - 1 }, (_, i) => page(i + 2)));
    return [first, ...more].flatMap((p) => p?.items ?? []).map((p: any) => readTouch(p, homeId)).filter((t): t is Touch => !!t);
  });

export const COLS = 96;
export const ROWS = 62;
/** Touches counted on a grid and blurred, so that the busiest spot is 1. Cells run left to right, then top to bottom; attack is to the right. */
export function heat(list: Touch[]): number[] {
  let grid: number[] = Array(COLS * ROWS).fill(0);
  for (const [, , x, y] of list) {
    const c = Math.max(0, Math.min(COLS - 1, Math.floor((x / 100) * COLS)));
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor((1 - y / 100) * ROWS)));
    grid[r * COLS + c]++;
  }
  // few touches need a wider blur, or a player's map is a scatter of dots
  const sigma = list.length > 250 ? 3.6 : 4.6;
  const reach = Math.ceil(sigma * 2.5);
  const k = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  const blur = (from: number[], dc: number, dr: number) => from.map((_, i) => {
    const c = i % COLS;
    const r = (i - c) / COLS;
    let sum = 0;
    for (let j = -reach; j <= reach; j++) {
      const cc = c + j * dc;
      const rr = r + j * dr;
      if (cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS) sum += from[rr * COLS + cc] * k[j + reach];
    }
    return sum;
  });
  grid = blur(blur(grid, 1, 0), 0, 1);
  const top = Math.max(...grid);
  return top ? grid.map((v) => v / top) : grid;
}

export type Spot = { id: string; x: number; y: number; n: number };
/** Where each player was on average when on the ball. Under ten touches says nothing. */
export function averages(list: Touch[]): Spot[] {
  const by = new Map<string, Spot>();
  for (const [, id, x, y] of list) {
    const s = by.get(id) ?? { id, x: 0, y: 0, n: 0 };
    by.set(id, { id, x: s.x + x, y: s.y + y, n: s.n + 1 });
  }
  return [...by.values()].filter((s) => s.n >= 10).map((s) => ({ ...s, x: s.x / s.n, y: s.y / s.n })).sort((a, b) => b.n - a.n);
}

// name in the feed, label, decimals, and whether it is a share of one
const TEAM: [string, string, number, boolean?][] = [
  ['expectedGoals', 'Expected goals (xG)', 2], ['expectedGoalsOnTarget', 'xG on target', 2], ['expectedAssists', 'Expected assists (xA)', 2],
  ['expectedGoalsOpenPlay', 'xG from open play', 2], ['expectedGoalsSetPlay', 'xG from set pieces', 2],
  ['touchesInOppBox', 'Touches in the opposition box', 0], ['finalThirdEntries', 'Entries into the final third', 0], ['penAreaEntries', 'Entries into the box', 0],
  ['bigChanceCreated', 'Big chances created', 0], ['ballRecovery', 'Balls recovered', 0], ['possWonAtt3rd', 'Possession won high up', 0], ['duelWinPct', 'Duels won', 0, true],
  ['ppda', 'Passes allowed per defensive action', 1], ['goalsPrevented', 'Goals prevented by the keeper', 2],
];
export const statMap = (root: any): Record<string, number> =>
  Object.fromEntries((root?.splits?.categories ?? []).flatMap((c: any) => c.stats ?? []).map((s: any) => [s.name, Number(s.value)]));

/** Expected goals, pressing and the like, as the provider publishes them. Rows neither side has are left out. */
export async function advancedStats(league: string, event: string, homeId: string, awayId: string, over: boolean): Promise<StatRow[]> {
  const one = (id: string) => cached(`espn:team-stats:${event}:${id}${over ? '' : ':live'}`, over ? 24 * 60 * MIN : MIN, async () =>
    statMap(await getJson(`${CORE}/${league}/events/${event}/competitions/${event}/competitors/${id}/statistics`)));
  const [h, a] = await Promise.all([one(homeId), one(awayId)]);
  // a competition without these numbers sends nothing or noughts for everything
  if (!h.touches && !a.touches) return [];
  return TEAM.filter(([k]) => Number.isFinite(h[k]) && Number.isFinite(a[k]) && (h[k] !== 0 || a[k] !== 0)).map(([k, label, dp, share]) => {
    const show = (v: number) => (share ? `${Math.round(v * 100)}%` : v.toFixed(dp));
    return { label, home: show(h[k]), away: show(a[k]) };
  });
}
