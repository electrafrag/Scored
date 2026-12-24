export type Scheme = 'dark' | 'light';

const DARK = {
  base: '#06050C', ink: '#F5F3FF', inkDim: 'rgba(235,232,255,0.66)', inkFaint: 'rgba(235,232,255,0.38)',
  live: '#FF4D6D', win: '#34D399', warn: '#FBBF24', sheet: '#15121F', overlay: '255,255,255', rim: '#FFFFFF',
};
const LIGHT: typeof DARK = {
  base: '#F4F3F8', ink: '#14111F', inkDim: 'rgba(20,17,31,0.70)', inkFaint: 'rgba(20,17,31,0.48)',
  live: '#D31C45', win: '#0C7C55', warn: '#A64B07', sheet: '#FFFFFF', overlay: '20,17,31', rim: '#2A2442',
};

/** The palette in use. Read it while rendering (never copy it into a module constant): it changes with the theme. */
export const colors = { ...DARK };
export let scheme: Scheme = 'dark';
export function applyScheme(next: Scheme) {
  if (next === scheme) return;
  scheme = next;
  Object.assign(colors, next === 'light' ? LIGHT : DARK);
}
/** Hairlines and faint fills: white on dark, ink on light. */
export const line = (alpha: number) => `rgba(${colors.overlay},${alpha})`;

export const radius = { sm: 12, md: 18, lg: 26, xl: 34, pill: 999 };

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
};
