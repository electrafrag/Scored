import { type Prediction, points } from './predict';

/** A friends' league without a server: each player sends a code holding their predictions. */
export type Pick = { id: string; feed: string; h: number; a: number; kickoff: number; made: number };
export type Friend = { name: string; picks: Pick[] };
export type Results = Record<string, { h: number; a: number } | 'void'>;

const HEAD = 'SCORED1:';

export function makeCode(name: string, list: Prediction[]): string {
  const picks = list.filter((p) => p.made).sort((a, b) => b.kickoff - a.kickoff).slice(0, 40).map((p) => [p.id, p.feed, p.h, p.a, p.kickoff, p.made]);
  return HEAD + encodeURIComponent(JSON.stringify([name, picks]));
}

/** Reads a code out of a pasted message; null when there is none or it is damaged. */
export function readCode(text: string): Friend | null {
  const from = text.indexOf(HEAD);
  if (from < 0) return null;
  try {
    const [name, rows] = JSON.parse(decodeURIComponent(text.slice(from + HEAD.length).trim().split(/\s/)[0]));
    const picks: Pick[] = (rows as any[])
      .map(([id, feed, h, a, kickoff, made]) => ({ id: String(id), feed: String(feed), h: Number(h), a: Number(a), kickoff: Number(kickoff), made: Number(made) }))
      .filter((p) => /^(soccer|basketball)\/[\w.]+$/.test(p.feed) && /^\w+$/.test(p.id) && Number.isInteger(p.h) && Number.isInteger(p.a) && p.made < p.kickoff);
    return typeof name === 'string' && name.trim() ? { name: name.trim().slice(0, 24), picks } : null;
  } catch {
    return null;
  }
}

export function score(picks: Pick[], results: Results) {
  let total = 0, exact = 0, marked = 0;
  for (const p of picks) {
    const n = points({ ...p, league: '', home: '', away: '', result: results[p.id] });
    if (n === null) continue;
    marked++;
    total += n;
    if (n === 3) exact++;
  }
  return { total, exact, marked };
}
