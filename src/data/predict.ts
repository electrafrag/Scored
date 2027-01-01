import type { Match } from './types';

/** Score predictions: stored on the phone, marked against the final result. */
export type Prediction = {
  id: string; feed: string; league: string; home: string; away: string; kickoff: number;
  h: number; a: number; // the guess
  made?: number; // when it was saved; the friends league only counts guesses made before kick-off
  result?: { h: number; a: number } | 'void'; // filled once the match is over; void when it was not played
};

const DAY = 86400000;
/** What a match means for a prediction; null while it can still be played. A delay or a stoppage is not the end of it. */
export function resultOf(m: Match): Prediction['result'] | null {
  if (m.off) return /^(Postp|Canc|Aband)/.test(m.off) ? 'void' : null;
  return m.status === 'finished' && m.homeScore != null && m.awayScore != null ? { h: m.homeScore, a: m.awayScore } : null;
}
/** Whether to look a match up: it should be over and has no score, or it was called off lately and may have been played since. */
export const isDue = (kickoff: number, result: Prediction['result'], now = Date.now()) =>
  now > kickoff + 100 * 60_000 && (!result || (result === 'void' && now < kickoff + 30 * DAY));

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
