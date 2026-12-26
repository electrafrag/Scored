import { LANGS, TABLE } from './strings';

export { LANGS };
export type Lang = (typeof LANGS)[number][0];

const rows = new Map(TABLE.trim().split('\n').map((l) => { const [en, ...rest] = l.split('|'); return [en, rest] as const; }));
let at = -1; // -1 is English

/** Set once per render of the root, before anything below draws. */
export function applyLanguage(lang: string) {
  at = LANGS.findIndex((l) => l[0] === lang) - 1;
}
export const tr = (s: string): string => (at < 0 ? s : rows.get(s)?.[at] ?? s);
