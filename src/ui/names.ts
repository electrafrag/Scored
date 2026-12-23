import type { Team } from '@/data/types';

/** The feed's short name ("Spurs", "Wizards") when the full one would not fit. */
export const fitName = (t: Team, maxChars: number) => (t.short && t.name.length > maxChars ? t.short : t.name);
