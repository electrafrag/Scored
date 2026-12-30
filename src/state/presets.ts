import { HOME, LAYOUTS, MOTION, SURFACE, cleanHome, cleanLayouts, cleanMotion, cleanOverrides, cleanSurface } from '@/theme/look';
import { ANIMS, AnimStyle, ColorMode, Speed } from '@/theme/presets';
import type { State } from './store';

/** The part of the settings that a preset or a backup carries. */
export type Look = Pick<State, 'surface' | 'overrides' | 'motion' | 'home' | 'layouts' | 'appearance' | 'colorMode' | 'color1' | 'color2' | 'anim' | 'speed' | 'vividness' | 'glass' | 'accent' | 'density'>;
export type UserPreset = { id: string; name: string; look: Look };

export const lookOf = (s: State): Look => ({
  surface: s.surface, overrides: s.overrides, motion: s.motion, home: s.home, layouts: s.layouts, appearance: s.appearance, colorMode: s.colorMode,
  color1: s.color1, color2: s.color2, anim: s.anim, speed: s.speed, vividness: s.vividness, glass: s.glass, accent: s.accent, density: s.density,
});

/** Built-in presets change the style, never your colours or Home layout. */
export const BUILT_IN: { id: string; name: string; look: Partial<Look> }[] = [
  { id: 'glass', name: 'Liquid Glass', look: { surface: { ...SURFACE, style: 'glass' }, overrides: {}, motion: MOTION, anim: 'drift', glass: 'all' } },
  { id: 'minimal', name: 'Minimal', look: { surface: { ...SURFACE, style: 'minimal', border: 'thin' }, overrides: {}, motion: MOTION, anim: 'still', glass: 'bar' } },
  { id: 'classic', name: 'Classic', look: { surface: SURFACE, overrides: {}, motion: MOTION, anim: 'drift', speed: 'normal', vividness: 'normal', glass: 'bar' } },
  { id: 'performance', name: 'Performance', look: { surface: { ...SURFACE, style: 'solid' }, overrides: {}, motion: { ...MOTION, transition: 'fade', entrance: 'off' }, anim: 'still', glass: 'off' } },
];

const hex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** Validates a look from a backup or an older version; anything unusable is left out. */
export function cleanLook(v: any): Partial<Look> {
  const out: Partial<Look> = {};
  if (!v || typeof v !== 'object') return out;
  if (v.surface) out.surface = cleanSurface(v.surface);
  if (v.overrides) out.overrides = cleanOverrides(v.overrides);
  if (v.motion) out.motion = cleanMotion(v.motion);
  if (v.home) out.home = cleanHome(v.home);
  if (v.layouts) out.layouts = cleanLayouts(v.layouts);
  if (['dark', 'light', 'system'].includes(v.appearance)) out.appearance = v.appearance;
  if (v.colorMode === 'one' || v.colorMode === 'two') out.colorMode = v.colorMode as ColorMode;
  if (hex(v.color1)) out.color1 = v.color1;
  if (hex(v.color2)) out.color2 = v.color2;
  if (ANIMS.some((a) => a.id === v.anim)) out.anim = v.anim as AnimStyle;
  if (['slow', 'normal', 'fast'].includes(v.speed)) out.speed = v.speed as Speed;
  if (['soft', 'normal', 'vivid'].includes(v.vividness)) out.vividness = v.vividness;
  if (['all', 'cards', 'bar', 'off'].includes(v.glass)) out.glass = v.glass;
  else if (v.fullGlass === true) out.glass = 'all';
  if (v.accent === null || hex(v.accent)) out.accent = v.accent;
  if (['compact', 'comfortable', 'roomy'].includes(v.density)) out.density = v.density;
  return out;
}

export const DEFAULT_LOOK: Partial<Look> = { ...BUILT_IN[2].look, home: HOME, layouts: LAYOUTS, appearance: 'dark', accent: null, density: 'comfortable' };

// ------------------------------------------------------------------ backup
export const makeBackup = (s: State) =>
  JSON.stringify({ app: 'scored', version: 1, look: lookOf(s), presets: s.presets, favTeams: s.favTeams, favPlayers: s.favPlayers, favLeagues: s.favLeagues, alerts: s.alerts, name: s.name, prefs: { haptics: s.haptics, refresh: s.refresh, sports: s.sports, startTab: s.startTab } });

/** Turns backup text into a settings patch. Throws when the text is not a Scored backup. The API key is never included. */
export function readBackup(text: string): Partial<State> {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    j = null;
  }
  if (j?.app !== 'scored') throw new Error('That is not a Scored backup.');
  const named = (l: any) => (Array.isArray(l) ? l.filter((x) => x && x.id != null && typeof x.name === 'string') : undefined);
  const out: Partial<State> = { ...cleanLook(j.look) };
  const teams = named(j.favTeams);
  const players = named(j.favPlayers);
  if (teams) out.favTeams = teams;
  if (players) out.favPlayers = players;
  if (Array.isArray(j.favLeagues)) out.favLeagues = j.favLeagues.filter((x: unknown) => typeof x === 'string');
  if (Array.isArray(j.presets)) out.presets = j.presets.filter((p: any) => p?.id && typeof p.name === 'string').map((p: any) => ({ id: String(p.id), name: p.name, look: cleanLook(p.look) as Look }));
  if (j.alerts && typeof j.alerts === 'object') out.alerts = { goals: !!j.alerts.goals, kickoff: !!j.alerts.kickoff, final: !!j.alerts.final, updates: !!j.alerts.updates };
  if (typeof j.name === 'string') out.name = j.name;
  const p = j.prefs ?? {};
  if (['full', 'light', 'off'].includes(p.haptics)) out.haptics = p.haptics;
  if (['fast', 'normal', 'saver', 'off'].includes(p.refresh)) out.refresh = p.refresh;
  if (['index', 'scores', 'news'].includes(p.startTab)) out.startTab = p.startTab;
  if (Array.isArray(p.sports)) out.sports = p.sports.filter((x: unknown) => ['football', 'basketball', 'f1', 'motogp', 'tennis'].includes(x as string));
  return out;
}
