/** ATP and WTA from ESPN. */
import { getJson } from './http';

export type Tour = 'atp' | 'wta';
export type TennisSide = { name: string; flag?: string; winner: boolean; sets: { games: number; tiebreak?: number; won: boolean }[] };
export type TennisMatch = { id: string; round: string; event: string; start: number; state: 'pre' | 'in' | 'post'; detail: string; sides: TennisSide[] };
export type TennisGroup = { title: string; matches: TennisMatch[] };
export type Rank = { rank: number; previous?: number; name: string; points: number; flag?: string };

const BASE = 'https://site.api.espn.com/apis/site/v2/sports/tennis';
const stamp = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

export async function tennisDay(tour: Tour, date: Date): Promise<TennisGroup[]> {
  const root = await getJson(`${BASE}/${tour}/scoreboard?dates=${stamp(date)}`, undefined, 20000);
  const out: TennisGroup[] = [];
  for (const ev of root?.events ?? []) {
    const groups = ev.groupings ?? [{ grouping: null, competitions: ev.competitions ?? [] }];
    for (const g of groups) {
      const kind: string = g.grouping?.displayName ?? '';
      // a combined event lists both tours; keep the one asked for
      if (/women/i.test(kind) ? tour === 'atp' : /men/i.test(kind) && tour === 'wta') continue;
      const matches: TennisMatch[] = [];
      for (const c of g.competitions ?? []) {
        const start = Date.parse(c.date ?? c.startDate);
        if (new Date(start).toDateString() !== date.toDateString()) continue;
        const sides: TennisSide[] = (c.competitors ?? []).map((p: any) => ({
          name: p.athlete?.displayName ?? p.roster?.displayName ?? p.athletes?.map((a: any) => a.displayName).join(' / ') ?? 'To be decided',
          flag: p.athlete?.flag?.href,
          winner: !!p.winner,
          sets: (p.linescores ?? []).map((l: any) => ({ games: Number(l.value) || 0, tiebreak: l.tiebreak, won: !!l.winner })),
        }));
        if (sides.length < 2) continue;
        const state = c.status?.type?.state ?? 'pre';
        matches.push({ id: String(c.id), round: c.round?.displayName ?? '', event: ev.name ?? '', start, state, detail: c.status?.type?.shortDetail ?? '', sides });
      }
      if (matches.length) out.push({ title: [ev.name, kind].filter(Boolean).join(' · '), matches: matches.sort((a, b) => a.start - b.start) });
    }
  }
  return out;
}

export async function tennisRankings(tour: Tour): Promise<Rank[]> {
  const root = await getJson(`${BASE}/${tour}/rankings`, undefined, 20000);
  return (root?.rankings?.[0]?.ranks ?? []).map((r: any) => ({ rank: r.current, previous: r.previous, name: r.athlete?.displayName ?? '', points: r.points, flag: r.athlete?.flag?.href ?? r.athlete?.flag }));
}
