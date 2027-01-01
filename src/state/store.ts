import { useSyncExternalStore } from 'react';
import { readJson, writeJson } from '@/data/storage';
import { setApiKey } from '@/data/apisports';
import type { Sport } from '@/data/types';
import { AnimStyle, ColorMode, PRESETS, Speed, XMAS } from '@/theme/presets';
import { HOME, HomeLayout, LAYOUTS, Layouts, MOTION, Motion, Overrides, SURFACE, Surface, cleanHome, cleanLayouts, cleanMotion, cleanOverrides, cleanSurface } from '@/theme/look';
import type { UserPreset } from './presets';
import type { Prediction } from '@/data/predict';
import type { Friend, Results } from '@/data/friends';

export type FavTeam = { id: number | string; name: string; logo?: string | null; source: 'espn' | 'api'; league?: string };
export type FavPlayer = { id: number; name: string; photo?: string | null; sport?: 'football' | 'basketball'; league?: string };
export type GlassLevel = 'all' | 'cards' | 'bar' | 'off';
export type Notice = { id: string; title: string; body: string; at: number; read: boolean };

export type BlackPage = 'matches' | 'teams' | 'players' | 'competitions' | 'racing' | 'home' | 'scores' | 'rest';

export type State = {
  black: Record<BlackPage, boolean>; // which pages are black with the background only at the top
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
  appearance: 'dark' | 'light' | 'system';
  colorMode: ColorMode;
  color1: string;
  color2: string;
  anim: AnimStyle;
  speed: Speed;
  vividness: 'soft' | 'normal' | 'vivid';
  glass: GlassLevel;
  onePageLook?: boolean; // the one-time move to the same page design everywhere has happened
  glassEverywhere?: boolean; // the one-time move to glass everywhere has happened
  surface: Surface;
  overrides: Overrides;
  motion: Motion;
  home: HomeLayout;
  layouts: Layouts;
  presets: UserPreset[];
  beforeXmas: Partial<State> | null; // what to go back to; set while the Christmas theme is on
  xmasOffered: boolean;
  lang: string;
  haptics: 'full' | 'light' | 'off';
  density: 'compact' | 'comfortable' | 'roomy';
  refresh: 'fast' | 'normal' | 'saver' | 'off';
  accent: string | null; // null follows the background colours
  sports: Sport[]; // the sports shown, in order; empty means all
  startTab: 'index' | 'scores' | 'news';
  predictions: Record<string, Prediction>;
  reminders: Record<string, string>; // match id to the scheduled notification
  liveAlerts: boolean; // alerts that keep coming while the app is closed (Android)
  friends: Friend[];
  results: Results; // final scores used by the friends league
};

const initial: State = {
  black: { matches: true, teams: true, players: true, competitions: true, racing: true, home: true, scores: true, rest: true },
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
  appearance: 'dark',
  colorMode: 'two',
  color1: PRESETS[0].c1,
  color2: PRESETS[0].c2,
  anim: 'drift',
  speed: 'normal',
  vividness: 'normal',
  glass: 'all',
  surface: SURFACE,
  overrides: {},
  motion: MOTION,
  home: HOME,
  layouts: LAYOUTS,
  presets: [],
  beforeXmas: null,
  xmasOffered: false,
  lang: 'en',
  haptics: 'full',
  density: 'comfortable',
  refresh: 'normal',
  accent: null,
  sports: [],
  startTab: 'index',
  predictions: {},
  reminders: {},
  liveAlerts: false,
  friends: [],
  results: {},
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
let hydrating: Promise<void> | null = null;
/** Reads the saved settings once; the screens and the background check share the same read. */
export const hydrate = () => (hydrating ??= load());
async function load() {
  const saved = await readJson<Partial<Omit<State, 'motion'>> & { palette?: string; motion?: Motion | boolean }>(KEY);
  state = { ...initial, ...((saved ?? {}) as Partial<State>), ready: true };
  // Carry over the palette and motion switch from earlier versions.
  if (saved && !saved.color1 && saved.palette) {
    const old = PRESETS.find((p) => p.id === saved.palette);
    if (old) state = { ...state, color1: old.c1, color2: old.c2 };
  }
  // liquid glass everywhere became the standard; move earlier installs over once, unless glass was switched off
  if (!saved?.glassEverywhere) state = { ...state, glass: state.glass === 'off' ? 'off' : 'all', glassEverywhere: true };
  // every page now shares one design: black, with colour at the top. Each can still be switched back in Settings.
  state = { ...state, black: { ...initial.black, ...(saved?.onePageLook ? state.black : {}) }, onePageLook: true };
  if (saved && !saved.anim && saved.motion === false) state = { ...state, anim: 'still' };
  state = {
    ...state,
    surface: cleanSurface(state.surface),
    overrides: cleanOverrides(state.overrides),
    motion: cleanMotion(state.motion), // older versions stored a true/false here; it becomes the defaults
    home: cleanHome(state.home),
    layouts: cleanLayouts(state.layouts),
    presets: Array.isArray(state.presets) ? state.presets : [],
    haptics: ['full', 'light', 'off'].includes(state.haptics) ? state.haptics : 'full',
    density: ['compact', 'comfortable', 'roomy'].includes(state.density) ? state.density : 'comfortable',
    refresh: ['fast', 'normal', 'saver', 'off'].includes(state.refresh) ? state.refresh : 'normal',
    startTab: ['index', 'scores', 'news'].includes(state.startTab) ? state.startTab : 'index',
    sports: Array.isArray(state.sports) ? state.sports : [],
  };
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

export type Festive = 'off' | 'snow' | 'santa';
export function setChristmas(mode: Festive) {
  if (mode === 'off') return patch({ ...state.beforeXmas, beforeXmas: null });
  const { colorMode, color1, color2, anim, appearance, vividness } = state;
  // switching between the two Christmas looks must not overwrite the look to go back to
  patch({ ...XMAS[mode], beforeXmas: state.beforeXmas ?? { colorMode, color1, color2, anim, appearance, vividness }, xmasOffered: true });
}
export const festiveMode = (s: { beforeXmas: unknown; anim: string }): Festive => (!s.beforeXmas ? 'off' : s.anim === 'santa' ? 'santa' : 'snow');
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
