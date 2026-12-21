import { useSyncExternalStore } from 'react';
import { readJson, writeJson } from '@/data/storage';
import { setApiKey } from '@/data/apisports';
import type { Sport } from '@/data/types';

export type FavTeam = { id: number | string; name: string; logo?: string | null; source: 'espn' | 'api'; league?: string };
export type FavPlayer = { id: number; name: string; photo?: string | null };
export type Notice = { id: string; title: string; body: string; at: number; read: boolean };

export type State = {
  ready: boolean;
  onboarded: boolean;
  name: string;
  sport: Sport;
  apiKey: string;
  favTeams: FavTeam[];
  favPlayers: FavPlayer[];
  favLeagues: string[];
  alerts: { goals: boolean; kickoff: boolean; final: boolean; updates: boolean };
  notices: Notice[];
  palette: string;
  vividness: 'soft' | 'normal' | 'vivid';
  motion: boolean;
};

const initial: State = {
  ready: false,
  onboarded: false,
  name: '',
  sport: 'football',
  apiKey: '',
  favTeams: [],
  favPlayers: [],
  favLeagues: [],
  alerts: { goals: true, kickoff: true, final: true, updates: true },
  notices: [],
  palette: 'violet',
  vividness: 'normal',
  motion: true,
};

let state: State = initial;
const subs = new Set<() => void>();
const KEY = 'scored:state:v1';

function emit() {
  subs.forEach((f) => f());
}
export function patch(p: Partial<State>) {
  state = { ...state, ...p };
  if (p.apiKey !== undefined) setApiKey(state.apiKey);
  emit();
  const { ready, ...persist } = state;
  void writeJson(KEY, persist);
}
export async function hydrate() {
  const saved = await readJson<Partial<State>>(KEY);
  state = { ...initial, ...(saved ?? {}), ready: true };
  if (state.apiKey) setApiKey(state.apiKey);
  emit();
}
export const getState = () => state;
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => sel(state),
  );
}

export function toggleTeam(t: FavTeam) {
  const has = state.favTeams.some((x) => String(x.id) === String(t.id));
  patch({ favTeams: has ? state.favTeams.filter((x) => String(x.id) !== String(t.id)) : [...state.favTeams, t] });
}
export function togglePlayer(p: FavPlayer) {
  const has = state.favPlayers.some((x) => x.id === p.id);
  patch({ favPlayers: has ? state.favPlayers.filter((x) => x.id !== p.id) : [...state.favPlayers, p] });
}
export function toggleLeague(id: string) {
  patch({ favLeagues: state.favLeagues.includes(id) ? state.favLeagues.filter((x) => x !== id) : [...state.favLeagues, id] });
}
export function addNotice(title: string, body: string, id = String(Date.now())) {
  if (state.notices.some((n) => n.id === id)) return;
  patch({ notices: [{ id, title, body, at: Date.now(), read: false }, ...state.notices].slice(0, 100) });
}
