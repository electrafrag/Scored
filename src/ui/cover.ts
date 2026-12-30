import { useEffect, useSyncExternalStore } from 'react';
import { useIsFocused } from 'expo-router';

// The app background cannot be seen behind a black page, so it stops animating while one is in front.
let count = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useCovered = () => useSyncExternalStore(subscribe, () => count > 0);

export function useCover(solid: boolean) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!solid || !focused) return;
    let added = false;
    // wait for the page to finish sliding in, or the background would vanish while still in view
    const t = setTimeout(() => {
      added = true;
      count++;
      emit();
    }, 450);
    return () => {
      clearTimeout(t);
      if (added) {
        count--;
        emit();
      }
    };
  }, [solid, focused]);
}
