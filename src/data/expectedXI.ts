import { cached } from './cache';
import { parseRoster } from './espn';
import { getJson } from './http';
import type { Lineup, LineupPlayer } from './types';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const MIN = 60_000;
const LOOK_BACK = 6;
const FADE = 0.5; // each match further back counts half as much; best of the values tried on 666 league line-ups

export type Past = { slug: string; lineup: Lineup; sentOff: string[] };
export type Missing = { name: string; why: string };
export type Expected = { lineup: Lineup; starts: Record<string, number>; from: number; missing: Missing[] };

/** The line of the team a position belongs to. */
const lineOf = (p: string) => (/^G/.test(p) ? 0 : /^(CD|CB|LB|RB|LWB|RWB|WB|SW|D$|D-)/.test(p) ? 1 : /^(DM|CM|LM|RM|AM|M$|CDM|CAM|LAM|RAM)/.test(p) ? 2 : 3);

/**
 * A likely eleven from a team's latest line-ups, newest first: the usual shape, with the players who have
 * started most lately in the places they play. `out` are players known to be unavailable, by id.
 */
export function predictXI(past: Past[], slug: string, out: ReadonlySet<string> = new Set()): Omit<Expected, 'missing'> | null {
  const games = past.filter((g) => g.lineup.players.filter((p) => p.starter && p.id).length === 11).slice(0, LOOK_BACK);
  if (games.length < 2) return null;
  const weight = games.map((g, i) => FADE ** i * (g.slug === slug ? 1 : 0.5));
  const total = new Map<string, number>();
  const at = new Map<string, Map<string, number>>();
  const who = new Map<string, LineupPlayer>();
  const starts: Record<string, number> = {};
  const shape = new Map<string, number>();
  const add = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  games.forEach((g, i) => {
    add(shape, g.lineup.formation, weight[i]);
    for (const p of g.lineup.players) {
      if (!p.id || out.has(p.id) || !(p.starter || p.subbedIn)) continue;
      if (!who.has(p.id) || (p.starter && !starts[p.id])) who.set(p.id, p);
      if (!p.starter) { add(total, p.id, weight[i] * 0.15); continue; }
      starts[p.id] = (starts[p.id] ?? 0) + 1;
      add(total, p.id, weight[i]);
      if (!at.has(p.id)) at.set(p.id, new Map());
      add(at.get(p.id)!, p.pos, weight[i]);
    }
  });
  const formation = [...shape].sort((a, b) => b[1] - a[1])[0][0];
  const slots = games.find((g) => g.lineup.formation === formation)!.lineup.players.filter((p) => p.starter).map((p) => p.pos);
  const pairs: { fit: number; id: string; slot: number }[] = [];
  for (const [id, all] of total) {
    const played = at.get(id);
    const usual = played ? [...played].sort((a, b) => b[1] - a[1])[0][0] : who.get(id)!.pos;
    slots.forEach((pos, slot) => {
      if ((lineOf(pos) === 0) !== (lineOf(usual) === 0)) return; // keepers only in goal
      const same = played?.get(pos) ?? 0;
      const near = [...(played ?? [])].reduce((n, [p, w]) => n + (lineOf(p) === lineOf(pos) ? w : 0), 0);
      pairs.push({ fit: same + (near - same) * 0.9 + (all - near) * 0.35, id, slot });
    });
  }
  const eleven: LineupPlayer[] = [];
  const taken = new Set<string>();
  const filled = new Set<number>();
  for (const { id, slot } of pairs.sort((a, b) => b.fit - a.fit)) {
    if (taken.has(id) || filled.has(slot)) continue;
    taken.add(id);
    filled.add(slot);
    const p = who.get(id)!;
    eleven[slot] = { id, name: p.name, number: p.number, photo: p.photo, pos: slots[slot], starter: true };
  }
  const players = eleven.filter(Boolean);
  return players.length === 11 ? { lineup: { formation, players }, starts, from: games.length } : null;
}

/** One finished match, reduced to what the prediction needs, so a season of them can be kept. */
const pastGame = (slug: string, event: string, teamId: string): Promise<Past | null> =>
  cached(`espn:xi:${event}:${teamId}`, 30 * 24 * 60 * MIN, async () => {
    const root = await getJson(`${SITE}/${slug}/summary?event=${event}`, undefined, 20000);
    const lineup = parseRoster((root?.rosters ?? []).find((r: any) => String(r.team?.id) === teamId));
    const sentOff = (root?.keyEvents ?? []).filter((e: any) => /red card/i.test(e.type?.text ?? '') && String(e.team?.id) === teamId).map((e: any) => String(e.participants?.[0]?.athlete?.id ?? ''));
    return lineup ? { slug, lineup: { ...lineup, players: lineup.players.filter((p) => p.starter || p.subbedIn) }, sentOff } : null;
  });

/** A team's finished competitive matches, newest first, from the year before the match. */
const playedBefore = (schedule: any, kickoff: number): any[] => (schedule?.events ?? [])
  .filter((e: any) => (e.competitions?.[0]?.status?.type ?? e.status?.type)?.completed && Date.parse(e.date) < kickoff && Date.parse(e.date) > kickoff - 365 * 24 * 60 * MIN && e.league?.slug && !/friendly/i.test(e.league.slug))
  .sort((a: any, b: any) => Date.parse(b.date) - Date.parse(a.date));

/** A prediction for a match that has no line-up yet; null when the last matches have none to go by. */
export async function expectedXI(league: string, teamId: string, kickoff: number): Promise<Expected | null> {
  const games = async (season = '') => playedBefore(await cached(`espn:${SITE}/all/teams/${teamId}/schedule${season}`, 10 * MIN, () => getJson(`${SITE}/all/teams/${teamId}/schedule${season}`)), kickoff);
  const [now, squad] = await Promise.all([
    games(),
    league === 'all' ? null : cached(`espn:${SITE}/${league}/teams/${teamId}/roster`, 30 * MIN, () => getJson(`${SITE}/${league}/teams/${teamId}/roster`)).catch(() => null),
  ]);
  // a new season starts with an empty list, so early on the end of the last one is used as well
  const done = now.length >= LOOK_BACK ? now : [...now, ...(await games(`?season=${new Date(kickoff).getUTCFullYear() - 1}`).catch(() => []))].filter((e, i, all) => all.findIndex((x) => x.id === e.id) === i);
  const past = (await Promise.all(done.slice(0, LOOK_BACK + 1).map((e) => pastGame(e.league.slug, String(e.id), teamId).catch(() => null)))).filter((g): g is Past => !!g);
  const missing: Missing[] = [];
  const out = new Set<string>();
  // a red card bans a player from the next match of the same competition
  const last = past.find((g) => g.slug === league);
  for (const id of last?.sentOff ?? []) {
    const p = last!.lineup.players.find((x) => x.id === id);
    if (!p || out.has(id)) continue;
    out.add(id);
    missing.push({ name: p.name, why: 'Sent off last time' });
  }
  for (const a of (squad?.athletes ?? []).flatMap((x: any) => x.items ?? [x])) {
    const hurt = a.injuries?.[0];
    const back = Date.parse(hurt?.details?.returnDate ?? '');
    if (!hurt || out.has(String(a.id)) || back <= kickoff) continue;
    out.add(String(a.id));
    missing.push({ name: a.displayName ?? '', why: hurt.details?.type ?? hurt.status ?? 'Injured' });
  }
  const xi = predictXI(past, league, out);
  return xi && { ...xi, missing };
}
