import type { PlayerPage, SquadMember, StatSplit } from './espnStats';

type Stat = StatSplit['stats'][number];
export type Figure = { label: string; value: number };

const find = (stats: Stat[], name: string, display: RegExp) =>
  stats.find((s) => s.name === name && Number.isFinite(s.value)) ?? stats.find((s) => display.test(s.display ?? '') && Number.isFinite(s.value));

const get = (stats: Stat[]) => ({
  apps: find(stats, 'appearances', /^(appearances|games played)$/i)?.value,
  starts: find(stats, 'starts', /^(starts|games started)$/i)?.value,
  subs: find(stats, 'subIns', /^(substitute appearances|sub(stitute)? ins?)$/i)?.value,
  goals: find(stats, 'totalGoals', /^(total )?goals$/i)?.value,
  assists: find(stats, 'goalAssists', /^(goal )?assists$/i)?.value,
  saves: find(stats, 'saves', /^saves$/i)?.value,
  conceded: find(stats, 'goalsConceded', /^goals (conceded|against)$/i)?.value,
});

/**
 * A footballer's headline figures for the league season: appearances, goals and assists.
 * ESPN's player feed often gives starts only, so appearances come from the club's squad list when it has them.
 */
export function footballFigures(p: PlayerPage, member?: SquadMember): Figure[] {
  const s = get(p.splits[0]?.stats ?? []);
  // the squad list is only trusted when it covers at least the matches this player started
  const squad = member && member.apps > 0 && member.apps >= (s.starts ?? 0) ? member : undefined;
  const apps = s.apps ?? squad?.apps ?? (s.starts !== undefined && s.subs !== undefined ? s.starts + s.subs : undefined);
  const first: Figure | null = apps !== undefined ? { label: 'Appearances', value: apps } : s.starts !== undefined ? { label: 'Starts', value: s.starts } : null;
  const keeper = /keeper/i.test(p.position ?? '');
  const rest: [string, number | undefined][] = keeper
    ? [['Saves', s.saves], ['Goals conceded', s.conceded]]
    : [['Goals', s.goals ?? squad?.goals], ['Assists', s.assists ?? squad?.assists]];
  return [...(first ? [first] : []), ...rest.flatMap(([label, value]) => (value === undefined ? [] : [{ label, value }]))];
}

const ORDER = ['appearances', 'starts', 'subIns', 'totalGoals', 'goalAssists', 'saves', 'totalShots', 'shotsOnTarget'];
const rank = (s: Stat) => (ORDER.indexOf(s.name) + 1 || ORDER.length + 1);
/** Season figures with the ones people look for first. */
export const byImportance = (stats: Stat[]) => [...stats].sort((a, b) => rank(a) - rank(b));
