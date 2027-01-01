import { getJson } from './http';
import values from './values.json';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';

export type PlayerFacts = { age?: number; height?: number; heightText?: string; nation?: string; flag?: string; value?: number; rating?: number };

const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const VALUES = (values as { asOf: string; v: Record<string, (string | number)[][]> });
export const valuesDate = VALUES.asOf;

/** A birth date as YYYY-MM-DD. A slashed date can be read two ways, so both are returned. */
function birthDays(born: string): string[] {
  if (/^\d{4}-\d{2}-\d{2}/.test(born)) return [born.slice(0, 10)];
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(born);
  if (!m) return [];
  const iso = (month: string, day: string) => (+month <= 12 ? `${m[3]}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : null);
  return [...new Set([iso(m[2], m[1]), iso(m[1], m[2])])].filter((d): d is string => !!d);
}

let byName: Map<string, number | null> | null = null; // null marks a name two players share

/** Market value for a player: birth date plus a shared part of the name, or an exact unique name when no birth date is published. */
export function marketValue(name: string, born?: string): number | undefined {
  const days = born ? birthDays(born) : [];
  if (!days.length) {
    if (!byName) {
      byName = new Map();
      for (const list of Object.values(VALUES.v)) for (const [n, v] of list) byName.set(String(n), byName.has(String(n)) ? null : Number(v));
    }
    return byName.get(norm(name)) ?? undefined;
  }
  const parts = norm(name).split(' ');
  const hits = days.flatMap((d) => VALUES.v[d] ?? []).filter(([n]) => String(n).split(' ').some((w) => w.length > 2 && parts.includes(w)));
  return hits.length === 1 ? Number(hits[0][1]) : undefined;
}

export const money = (n: number) => (n >= 1e9 ? `€${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `€${+(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : `€${Math.round(n / 1000)}k`);
export const feet = (inches: number) => `${Math.floor(inches / 12)}' ${Math.round(inches % 12)}"`;

/** Age, height, nationality and value for a whole squad, by ESPN player id. */
export async function squadFacts(league: string, teamId: string): Promise<Record<string, PlayerFacts>> {
  const root = await getJson(`${SITE}/${league}/teams/${teamId}/roster`);
  const out: Record<string, PlayerFacts> = {};
  for (const a of (root?.athletes ?? []).flatMap((x: any) => x.items ?? [x])) {
    out[String(a.id)] = {
      age: a.age,
      height: a.height || undefined,
      heightText: a.displayHeight,
      nation: a.citizenship,
      flag: a.flag?.href,
      value: marketValue(a.displayName ?? '', a.dateOfBirth),
    };
  }
  return out;
}

/** Scored's own estimate (not an official or Sofascore rating) from ESPN's match stats. */
export function rate(s: Record<string, number>, pos: string): number | undefined {
  if ((s.minutes ?? 0) < 10) return undefined;
  const v = (k: string) => s[k] ?? 0;
  const keeper = /^G/.test(pos);
  const back = keeper || /^(CD|CB|LB|RB|LWB|RWB|D$|D-|SW)/.test(pos);
  let r = 6.4;
  r += v('totalGoals') * (back ? 1.2 : 1) + v('goalAssists') * 0.7 + v('shotsOnTarget') * 0.15 - v('shotsOffTarget') * 0.03;
  r += v('shotAssists') * 0.15 + v('bigChanceCreated') * 0.2 - v('bigChanceMissed') * 0.3;
  if (v('totalPasses') >= 15) r += (v('passPct') - 0.8) * 1.5;
  r += v('effectiveTackles') * 0.12 + v('interceptions') * 0.12 + v('effectiveClearance') * 0.05 + v('ballRecovery') * 0.04;
  r += (v('duelsWon') - v('duelsLost')) * 0.07 - v('turnover') * 0.05 - v('foulsCommitted') * 0.08;
  r -= v('yellowCards') * 0.3 + v('redCards') * 1.5 + v('ownGoals') + v('penaltyKickConceded') * 0.6;
  if (keeper) r += v('saves') * 0.25;
  if (back) r += v('goalsConceded') ? -v('goalsConceded') * (keeper ? 0.25 : 0.15) : v('minutes') >= 60 ? 0.5 : 0;
  return Math.round(Math.min(10, Math.max(3, r)) * 10) / 10;
}

export async function playerMatchStats(league: string, event: string, teamId: string, playerId: string): Promise<Record<string, number>> {
  const root = await getJson(`${CORE}/${league}/events/${event}/competitions/${event}/competitors/${teamId}/roster/${playerId}/statistics/0`);
  const stats: Record<string, number> = {};
  for (const c of root?.splits?.categories ?? []) for (const x of c.stats ?? []) stats[x.name] = Number(x.value);
  return stats;
}

export async function matchRatings(league: string, event: string, teamId: string, players: { id?: string; pos: string }[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  if (!event) return out;
  await Promise.allSettled(
    players.filter((p) => p.id).map(async (p) => {
      const r = rate(await playerMatchStats(league, event, teamId, p.id!), p.pos);
      if (r != null) out[p.id!] = r;
    }),
  );
  return out;
}
