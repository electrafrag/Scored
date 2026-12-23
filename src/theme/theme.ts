import { useMemo } from 'react';
import { useStore } from '@/state/store';

import { ColorMode } from './presets';

export * from './presets';

// ---- colour maths -----------------------------------------------------------
export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const rgba = (h: string, a: number) => `rgba(${rgb(h).join(',')},${a})`;
export const mix = (a: string, b: string, t: number) => {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
};
export function hsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return hex(f(0) * 255, f(8) * 255, f(4) * 255);
}
function toHsl(h: string): [number, number, number] {
  const [r, g, b] = rgb(h).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue *= 60;
  return [(hue + 360) % 360, s, l];
}

/** Keeps any picked colour usable behind white text: very dark or very pale picks are pulled to a readable level. */
export function accentFrom(c: string, lightness = 0.6): string {
  const [h, s, l] = toHsl(c);
  if (s < 0.12) return hsl(h, s, lightness - 0.08);
  return hsl(h, Math.max(0.5, s), Math.min(lightness + 0.06, Math.max(lightness - 0.06, l)));
}

export type Theme = {
  colors: string[]; // four light sources for the background
  base: string;
  accent: string;
  accentSoft: string;
  accentFill: string; // translucent accent for selected glass
  second: string;
  glass: string; // tint for 'liquid' glass
  glassDeep: string; // tint for text-heavy glass
  glassFlat: string;
};

export function buildTheme(mode: ColorMode, c1: string, c2: string): Theme {
  const a = isHex(c1) ? c1 : '#7C3AED';
  const b = mode === 'two' && isHex(c2) ? c2 : mix(a, '#FFFFFF', 0.22);
  const colors = mode === 'two' ? [a, b, a, b] : [a, mix(a, '#FFFFFF', 0.22), mix(a, '#000000', 0.22), mix(a, '#FFFFFF', 0.38)];
  const accent = accentFrom(a);
  return {
    colors,
    base: mix('#050508', a, 0.055),
    accent,
    accentSoft: accentFrom(a, 0.76),
    accentFill: rgba(accent, 0.55),
    second: mode === 'two' ? accentFrom(b, 0.64) : accentFrom(a, 0.8),
    glass: rgba(mix(a, '#0B0B14', 0.6), 0.14),
    glassDeep: rgba(mix(a, '#08080F', 0.78), 0.36),
    glassFlat: rgba(mix(a, '#0A0A12', 0.74), 0.34),
  };
}

export function useTheme(): Theme {
  const mode = useStore((s) => s.colorMode);
  const c1 = useStore((s) => s.color1);
  const c2 = useStore((s) => s.color2);
  return useMemo(() => buildTheme(mode, c1, c2), [mode, c1, c2]);
}
