import { useMemo } from 'react';
import { SPORTS, type Sport } from '@/data/types';
import { useStore } from './store';

/** The sports the reader wants, in their order. Choosing none shows them all. */
export function orderSports(chosen: Sport[]) {
  const picked = chosen.flatMap((id) => SPORTS.find((s) => s.id === id) ?? []);
  return picked.length ? picked : SPORTS;
}
export function useSports() {
  const chosen = useStore((s) => s.sports);
  return useMemo(() => orderSports(chosen), [chosen]);
}
