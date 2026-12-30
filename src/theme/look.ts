// Everything the Customize screen can change, as plain data: no React, so it can be checked under Node.

export type SurfaceStyle = 'auto' | 'glass' | 'solid' | 'opaque' | 'translucent' | 'minimal';
export type Surface = {
  style: SurfaceStyle; // 'auto' is the original Scored look
  strength: 'low' | 'medium' | 'high';
  blur: 'light' | 'strong'; // the two blur levels the native glass offers
  corners: 'sharp' | 'default' | 'round';
  border: 'auto' | 'thin' | 'thick' | 'none';
  shadow: 'none' | 'soft' | 'deep';
  color: string | null; // null follows the theme
  padding: 'compact' | 'default' | 'roomy'; // space inside and between the contents of a card
  contrast: 'normal' | 'high'; // 'high' puts a darker backing behind the text
};
export type CardKind = 'match' | 'table' | 'news' | 'nav' | 'profile' | 'other';
export type Overrides = Partial<Record<CardKind, Partial<Surface>>>;

export const ENTRANCES = ['rise', 'drop', 'side', 'left', 'zoom', 'pop', 'flip', 'swing', 'fade', 'off'] as const;
export const PRESSES = ['shrink', 'sink', 'pop', 'tilt', 'dim', 'off'] as const;
export const TRANSITIONS = ['slide', 'ios', 'left', 'bottom', 'rise', 'fade', 'none'] as const;
export const OPENINGS = ['reveal', 'zoom', 'spin', 'drop', 'fade', 'snow', 'santa', 'off'] as const;
export type Motion = {
  speed: 'fast' | 'normal' | 'slow';
  reduce: 'system' | 'on' | 'off';
  transition: (typeof TRANSITIONS)[number];
  press: (typeof PRESSES)[number];
  entrance: (typeof ENTRANCES)[number];
  opening: (typeof OPENINGS)[number];
  tabs: boolean;
  shimmer: boolean;
  intensity: 'full' | 'subtle';
};

export type SectionId = 'live' | 'discover' | 'mine' | 'upcoming' | 'headlines';
export type HomeLayout = { sections: { id: SectionId; hidden: boolean }[]; headlines: 3 | 5 | 8; liveSize: 'compact' | 'large' };

export const CARD_KINDS: { id: CardKind; label: string }[] = [
  { id: 'match', label: 'Matches' },
  { id: 'table', label: 'Tables' },
  { id: 'news', label: 'News' },
  { id: 'nav', label: 'Navigation' },
  { id: 'profile', label: 'Profiles' },
  { id: 'other', label: 'Other' },
];
export const SECTION_LABEL: Record<SectionId, string> = { live: 'Live now', discover: 'Discover', mine: 'Your teams', upcoming: 'Coming up today', headlines: 'Headlines' };

export const SURFACE: Surface = { style: 'auto', strength: 'medium', blur: 'light', corners: 'default', border: 'auto', shadow: 'none', color: null, padding: 'default', contrast: 'normal' };
export const MOTION: Motion = { speed: 'normal', reduce: 'system', transition: 'slide', press: 'shrink', entrance: 'rise', opening: 'reveal', tabs: true, shimmer: true, intensity: 'full' };
export const HOME: HomeLayout = { sections: (['live', 'discover', 'mine', 'upcoming', 'headlines'] as const).map((id) => ({ id, hidden: false })), headlines: 5, liveSize: 'large' };

/** A card's own settings win over the global ones, field by field. */
export const resolveSurface = (global: Surface, own?: Partial<Surface>): Surface => (own ? { ...global, ...own } : global);

const oneOf = <V>(v: unknown, list: readonly V[], fallback: V): V => (list.includes(v as V) ? (v as V) : fallback);
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {});

const FIELDS = {
  style: ['auto', 'glass', 'solid', 'opaque', 'translucent', 'minimal'],
  strength: ['low', 'medium', 'high'],
  blur: ['light', 'strong'],
  corners: ['sharp', 'default', 'round'],
  border: ['auto', 'thin', 'thick', 'none'],
  shadow: ['none', 'soft', 'deep'],
  padding: ['compact', 'default', 'roomy'],
  contrast: ['normal', 'high'],
} as const;
const isColor = (v: unknown) => v === null || (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v));

/** Keeps only valid fields, so old or hand-edited data can never break the screen. */
function partialSurface(v: unknown): Partial<Surface> {
  const o = obj(v);
  const out: Record<string, unknown> = {};
  for (const [k, list] of Object.entries(FIELDS)) if ((list as readonly string[]).includes(o[k])) out[k] = o[k];
  if ('color' in o && isColor(o.color)) out.color = o.color;
  return out as Partial<Surface>;
}
export const cleanSurface = (v: unknown): Surface => ({ ...SURFACE, ...partialSurface(v) });

export function cleanOverrides(v: unknown): Overrides {
  const o = obj(v);
  const out: Overrides = {};
  for (const { id } of CARD_KINDS) {
    const p = partialSurface(o[id]);
    if (Object.keys(p).length) out[id] = p;
  }
  return out;
}

export function cleanMotion(v: unknown): Motion {
  const o = obj(v);
  return {
    speed: oneOf(o.speed, ['fast', 'normal', 'slow'] as const, MOTION.speed),
    reduce: oneOf(o.reduce, ['system', 'on', 'off'] as const, MOTION.reduce),
    transition: oneOf(o.transition, TRANSITIONS, MOTION.transition),
    // earlier versions stored these two as on/off
    press: o.press === false ? 'off' : oneOf(o.press, PRESSES, MOTION.press),
    entrance: o.entrance === false ? 'off' : oneOf(o.entrance, ENTRANCES, MOTION.entrance),
    opening: oneOf(o.opening, OPENINGS, MOTION.opening),
    tabs: typeof o.tabs === 'boolean' ? o.tabs : true,
    shimmer: typeof o.shimmer === 'boolean' ? o.shimmer : true,
    intensity: oneOf(o.intensity, ['full', 'subtle'] as const, MOTION.intensity),
  };
}

/** Saved order is kept; unknown sections are dropped and ones added by an update go to the end. */
export function cleanHome(v: unknown): HomeLayout {
  const o = obj(v);
  const seen = new Set<SectionId>();
  const sections: HomeLayout['sections'] = [];
  for (const s of Array.isArray(o.sections) ? o.sections : []) {
    const id = obj(s).id as SectionId;
    if (!(id in SECTION_LABEL) || seen.has(id)) continue;
    seen.add(id);
    sections.push({ id, hidden: !!obj(s).hidden });
  }
  HOME.sections.forEach((s, i) => {
    if (seen.has(s.id)) return;
    if (s.id === 'discover') sections.splice(Math.min(i, sections.length), 0, { ...s });
    else sections.push({ ...s });
  });
  return { sections, headlines: oneOf(o.headlines, [3, 5, 8] as const, HOME.headlines), liveSize: oneOf(o.liveSize, ['compact', 'large'] as const, HOME.liveSize) };
}

export type LayoutScreen = 'team' | 'match';
export type Block = { id: string; hidden: boolean };
export type Layouts = Record<LayoutScreen, Block[]>;
export const BLOCKS: Record<LayoutScreen, Record<string, string>> = {
  team: { next: 'Next match', form: 'Form', table: 'League position', squad: 'Squad numbers', valuable: 'Most valuable', leaders: 'Top scorers and assists' },
  match: { timeline: 'Timeline', info: 'Match info', form: 'Recent form', meetings: 'Previous meetings' },
};
const blocks = (s: LayoutScreen): Block[] => Object.keys(BLOCKS[s]).map((id) => ({ id, hidden: false }));
export const LAYOUTS: Layouts = { team: blocks('team'), match: blocks('match') };

/** Same rule as Home: saved order is kept, unknown blocks go, new ones are added at the end. */
export function cleanLayouts(v: unknown): Layouts {
  const one = (s: LayoutScreen) => {
    const seen = new Set<string>();
    const out: Block[] = [];
    for (const b of Array.isArray(obj(v)[s]) ? obj(v)[s] : []) {
      const id = obj(b).id;
      if (typeof id !== 'string' || !Object.hasOwn(BLOCKS[s], id) || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, hidden: !!obj(b).hidden });
    }
    return [...out, ...blocks(s).filter((b) => !seen.has(b.id))];
  };
  return { team: one('team'), match: one('match') };
}

export const move = <V>(list: V[], from: number, to: number): V[] => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
