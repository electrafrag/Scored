// Plain data with no imports, so both the store and the theme can use it.
export type AnimStyle = 'drift' | 'orbit' | 'pulse' | 'waves' | 'aurora' | 'snow' | 'santa' | 'floodlights' | 'pitch' | 'stars' | 'bokeh' | 'confetti' | 'rings' | 'rain' | 'embers' | 'meteors' | 'fireworks' | 'hexagons' | 'lava' | 'beams' | 'sunset' | 'still';
export type Speed = 'slow' | 'normal' | 'fast';
export type ColorMode = 'one' | 'two';

export const ANIMS: { id: AnimStyle; label: string }[] = [
  { id: 'drift', label: 'Drift' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'waves', label: 'Waves' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'snow', label: 'Snow' },
  { id: 'santa', label: 'Santa' },
  { id: 'floodlights', label: 'Floodlights' },
  { id: 'pitch', label: 'Pitch' },
  { id: 'stars', label: 'Night sky' },
  { id: 'bokeh', label: 'Bokeh' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'rings', label: 'Rings' },
  { id: 'rain', label: 'Match day rain' },
  { id: 'embers', label: 'Flares' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'meteors', label: 'Shooting stars' },
  { id: 'beams', label: 'Light show' },
  { id: 'lava', label: 'Lava' },
  { id: 'sunset', label: 'Sunset drive' },
  { id: 'hexagons', label: 'Net' },
  { id: 'still', label: 'Still' },
];
const festive = { colorMode: 'two', appearance: 'dark', vividness: 'vivid' } as const;
export const XMAS = {
  snow: { ...festive, color1: '#C8102E', color2: '#0F7B3F', anim: 'snow' },
  santa: { ...festive, color1: '#24399A', color2: '#B3122B', anim: 'santa' },
} as const;
export const SPEEDS: Record<Speed, number> = { slow: 1.8, normal: 1, fast: 0.45 };
export const VIVID = { soft: 0.55, normal: 0.85, vivid: 1.15 } as const;

export const PRESETS: { id: string; name: string; c1: string; c2: string }[] = [
  { id: 'violet', name: 'Violet', c1: '#7C3AED', c2: '#2563EB' },
  { id: 'aurora', name: 'Aurora', c1: '#10B981', c2: '#0EA5E9' },
  { id: 'sunset', name: 'Sunset', c1: '#F43F5E', c2: '#F97316' },
  { id: 'ocean', name: 'Ocean', c1: '#0EA5E9', c2: '#1D4ED8' },
  { id: 'crimson', name: 'Crimson', c1: '#DC2626', c2: '#9333EA' },
  { id: 'mono', name: 'Mono', c1: '#94A3B8', c2: '#475569' },
];
