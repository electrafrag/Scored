/** Score predictions: stored on the phone, marked against the final result. */
export type Prediction = {
  id: string; feed: string; league: string; home: string; away: string; kickoff: number;
  h: number; a: number; // the guess
  made?: number; // when it was saved; the friends league only counts guesses made before kick-off
  result?: { h: number; a: number } | 'void'; // filled once the match is over; void when it was not played
};

export const EXACT = 3;
export const OUTCOME = 1;

export function points(p: Prediction): number | null {
  const r = p.result;
  if (!r || r === 'void') return null;
  if (r.h === p.h && r.a === p.a) return EXACT;
  return Math.sign(r.h - r.a) === Math.sign(p.h - p.a) ? OUTCOME : 0;
}

/** Total points, exact scores, and how many of the latest marked matches in a row got the winner or draw right. */
export function summary(list: Prediction[]) {
  const marked = list.filter((p) => points(p) !== null).sort((a, b) => b.kickoff - a.kickoff);
  const miss = marked.findIndex((p) => points(p) === 0);
  return { total: marked.reduce((n, p) => n + points(p)!, 0), exact: marked.filter((p) => points(p) === EXACT).length, streak: miss < 0 ? marked.length : miss, marked: marked.length };
}

/** A daily streak: the same day changes nothing, the next day adds one, a gap starts again. */
export type Streak = { last: string; n: number; best: number };
export function extend(s: Streak | null, today: string): Streak {
  if (s?.last === today) return s;
  const gap = s ? Math.round((Date.parse(today) - Date.parse(s.last)) / 86400000) : 0;
  const n = s && gap === 1 ? s.n + 1 : 1;
  return { last: today, n, best: Math.max(n, s?.best ?? 0) };
}
