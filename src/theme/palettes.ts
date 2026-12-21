export type Palette = { id: string; name: string; orbs: [string, string, string, string]; base: string };
export const PALETTES: Palette[] = [
  { id: 'violet', name: 'Violet', orbs: ['#7C3AED', '#2563EB', '#C026D3', '#38BDF8'], base: '#06050C' },
  { id: 'aurora', name: 'Aurora', orbs: ['#10B981', '#0EA5E9', '#6366F1', '#22D3EE'], base: '#041014' },
  { id: 'sunset', name: 'Sunset', orbs: ['#F43F5E', '#F97316', '#A855F7', '#FBBF24'], base: '#0E0508' },
  { id: 'ocean', name: 'Ocean', orbs: ['#0EA5E9', '#1D4ED8', '#06B6D4', '#6366F1'], base: '#030812' },
  { id: 'crimson', name: 'Crimson', orbs: ['#DC2626', '#9333EA', '#E11D48', '#F472B6'], base: '#0C0407' },
  { id: 'mono', name: 'Mono', orbs: ['#94A3B8', '#475569', '#CBD5E1', '#64748B'], base: '#050506' },
];
export const paletteById = (id: string) => PALETTES.find((p) => p.id === id) ?? PALETTES[0];
export const VIVID = { soft: 0.55, normal: 0.85, vivid: 1.15 } as const;
