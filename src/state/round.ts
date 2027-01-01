import { readJson, writeJson } from '@/data/storage';
import type { Level, Question } from '@/data/scorium';

export type Turn = { id: string; points: number; answer: string | null; power?: boolean };
export type Mode = 'daily' | 'unlimited' | 'pack' | 'duel' | 'rush';
export type Round = { mode: Mode; level: Level; title: string; questions: Question[]; timed: boolean; turns: Turn[]; saveAs?: string; date?: string };
export type Career = { games: number; goals: number; bins: number; best: number; rush: number };

/** The round being played. The Scorium tab sets it, then opens the pitch. */
let round: Round | null = null;
export const getRound = () => round;
export const setRound = (r: Round | null) => void (round = r);

export const SHOTS = 7;
export const PACK_SHOTS = 10;
export const DUEL_SHOTS = 5; // each
export const SECONDS = 25;
export const RUSH_SECONDS = 60;

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const sum = (turns: Turn[]) => turns.reduce((n, x) => n + x.points, 0);

const CAREER = 'scorium:career';
const none: Career = { games: 0, goals: 0, bins: 0, best: 0, rush: 0 };
export const readCareer = async () => ({ ...none, ...((await readJson<Career>(CAREER)) ?? {}) });
/** Adds a finished round to the lifetime record. */
export async function record(r: Round, turns: Turn[]) {
  const c = await readCareer();
  const total = sum(turns);
  await writeJson(CAREER, {
    games: c.games + 1,
    goals: c.goals + turns.filter((t) => t.points > 0).length,
    bins: c.bins + turns.filter((t) => (t.power ? t.points / 2 : t.points) >= 90).length,
    best: r.mode === 'daily' || r.mode === 'unlimited' ? Math.max(c.best, total) : c.best,
    rush: r.mode === 'rush' ? Math.max(c.rush, turns.length) : c.rush,
  });
}
