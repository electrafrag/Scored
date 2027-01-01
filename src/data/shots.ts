import type { Extra, Side } from './matchExtra';
import type { Team } from './types';

/** Where a shot finished, as the commentary words it. `null` when the sentence does not say. */
export type Place = { x: -1 | 0 | 1; y: 'low' | 'mid' | 'high' } | null;
export type Attempt = { minute: string; at: number; side: Side; player: string; result: 'goal' | 'saved' | 'missed' | 'blocked' | 'woodwork'; place: Place; how: string; x?: number; y?: number; xg?: number };
type Moment = { at: number; side: Side; weight: number };

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
/** "45'+2'" counts as 45, so added time stays inside its own half. */
const at = (minute: string) => { const n = /^(\d+)/.exec(minute); return n ? Number(n[1]) : null; };

function sideOf(team: string | undefined, home: Team, away: Team): Side | null {
  const t = plain(team ?? '');
  if (!t) return null;
  const is = (x: Team) => [x.name, x.short].some((n) => !!n && plain(n) === t);
  if (is(home) !== is(away)) return is(home) ? 'home' : 'away';
  const near = (x: Team) => { const n = plain(x.name); return n.length > 3 && t.length > 3 && (n.includes(t) || t.includes(n)); };
  return near(home) !== near(away) ? (near(home) ? 'home' : 'away') : null;
}

function placeOf(text: string): Place {
  const spot = /(?:to|in) the (top|bottom) (left|right) corner/i.exec(text);
  if (spot) return { x: spot[2].toLowerCase() === 'left' ? -1 : 1, y: spot[1].toLowerCase() === 'top' ? 'high' : 'low' };
  if (/(?:to|in) the (?:high|top) cent(?:re|er) of the goal/i.test(text)) return { x: 0, y: 'high' };
  if (/(?:to|in) the cent(?:re|er) of the goal/i.test(text)) return { x: 0, y: 'mid' };
  return null;
}
/** Which way a miss went: the same shape, but read as outside the frame. */
function wideOf(text: string): Place {
  const way = /to the (left|right)/i.exec(text.replace(/assisted by.*/i, ''))?.[1]?.toLowerCase();
  if (/too high|high and wide|over the bar/i.test(text)) return { x: way === 'left' ? -1 : way === 'right' ? 1 : 0, y: 'high' };
  return way ? { x: way === 'left' ? -1 : 1, y: 'mid' } : null;
}
function howOf(text: string) {
  const foot = /(left footed|right footed|header)/i.exec(text)?.[1]?.toLowerCase();
  const from = /from (outside the box|(?:the )?(?:centre|center|left side|right side) of the (?:six yard )?box|very close range|more than \d+ yards|a difficult angle[^.,]*?)(?= |\.|,|$)/i.exec(text)?.[1]?.toLowerCase();
  const kind = /penalty/i.test(text) ? 'penalty' : foot === 'header' ? 'header' : foot ? `${foot.split(' ')[0]} foot` : '';
  const line = [kind, from && `from ${from}`].filter(Boolean).join(', ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** One sentence of commentary read as a shot, or null when it is something else. */
export function readAttempt(minute: string, text: string, home: Team, away: Team): Attempt | null {
  const t = at(minute);
  if (t === null) return null;
  // names may hold dots ("St. Juste"), and so may clubs ("1. FC Köln"), so the lead-in is removed whole
  const rest = text.replace(/^Goal!\s.*?\s\d+,\s.+?\s\d+\.\s+/i, '').replace(/^Attempt (?:missed|saved|blocked)\.\s+/i, '').replace(/^Penalty (?:saved|missed)!\s+/i, '').replace(/^Bad penalty by\s+/i, '');
  const who = /^([^(]{2,60}?) \(([^)]+)\)/.exec(rest);
  const result = /^goal!/i.test(text) ? 'goal' : /^(attempt|penalty) saved/i.test(text) ? 'saved' : /^(attempt|penalty) missed/i.test(text) ? 'missed' : /^attempt blocked/i.test(text) ? 'blocked' : /hits the (?:bar|(?:left|right) post)/i.test(text) ? 'woodwork' : null;
  if (!result || !who) return null;
  const side = sideOf(who[2], home, away);
  if (!side) return null;
  const frame = /hits the (bar|left post|right post)/i.exec(text)?.[1]?.toLowerCase();
  const place: Place = result === 'woodwork' ? { x: frame === 'bar' ? 0 : frame === 'left post' ? -1 : 1, y: frame === 'bar' ? 'high' : 'mid' } : result === 'missed' ? wideOf(text) : result === 'blocked' ? null : placeOf(text);
  return { minute, at: t, side, player: who[1].trim(), result, place, how: howOf(text) };
}

const WEIGHT = { goal: 4, saved: 3, woodwork: 3, missed: 2, blocked: 2 };
function readMoment(minute: string, text: string, home: Team, away: Team): Moment | null {
  const shot = readAttempt(minute, text, home, away);
  if (shot) return { at: shot.at, side: shot.side, weight: WEIGHT[shot.result] };
  const t = at(minute);
  if (t === null) return null;
  const corner = /^Corner,\s*([^.]+)\./i.exec(text);
  const offside = /^Offside,\s*([^.]+)\./i.exec(text);
  const kick = /\(([^)]+)\) wins a free kick (?:in the attacking half|on the (?:left|right) wing)/i.exec(text);
  const side = sideOf((corner ?? offside ?? kick)?.[1], home, away);
  return side ? { at: t, side, weight: corner ? 1.5 : 1 } : null;
}

/**
 * How often a shot like this goes in, from its distance, the width of goal it can see and whether it is a header.
 * Fitted to 13,479 shots of 478 league matches (August to December 2026); penalties are the share scored there.
 */
export function shotXg(x: number, y: number, header: boolean, penalty: boolean): number {
  if (penalty) return 0.78;
  const ahead = Math.max(0.5, (100 - x) * 1.05); // metres, on a 105 by 68 pitch
  const across = Math.abs(y - 50) * 0.68;
  const angle = Math.atan2(7.32 * ahead, ahead * ahead + across * across - 3.66 ** 2); // atan2 is already right inside the posts
  return 1 / (1 + Math.exp(1.6278 + 0.0779 * Math.hypot(ahead, across) - 1.5746 * angle + (header ? 1.4127 : 0)));
}

export const attempts = (commentary: Extra['commentary'], home: Team, away: Team) =>
  commentary.filter((c) => !c.shootout).map((c): Attempt | null => {
    const a = readAttempt(c.minute, c.text, home, away);
    return a && c.x != null && c.y != null ? { ...a, x: c.x, y: c.y, xg: shotXg(c.x, c.y, a.how.startsWith('Header'), a.how.startsWith('Penalty')) } : a;
  }).filter((x): x is Attempt => !!x).sort((a, b) => a.at - b.at);

/** How much each side attacked in every five minutes. Empty when the commentary is too thin to say anything. */
export function pulse(commentary: Extra['commentary'], home: Team, away: Team, step = 5) {
  const all = commentary.map((c) => readMoment(c.minute, c.text, home, away)).filter((x): x is Moment => !!x);
  if (all.length < 6) return [];
  const end = Math.max(90, ...all.map((m) => m.at));
  const bins = Array.from({ length: Math.ceil(end / step) }, () => ({ home: 0, away: 0 }));
  for (const m of all) bins[Math.min(bins.length - 1, Math.floor(Math.max(0, m.at - 1) / step))][m.side] += m.weight;
  return bins;
}
