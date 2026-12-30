import { useReducedMotion } from 'react-native-reanimated';
import { useStore } from './store';

const SCALE = { fast: 0.6, normal: 1, slow: 1.6 };

/** The animation settings in the form components need. */
export function useMotion() {
  const m = useStore((s) => s.motion);
  const system = useReducedMotion();
  const reduced = m.reduce === 'on' || (m.reduce === 'system' && system);
  return {
    reduced,
    amount: m.intensity === 'subtle' ? 0.4 : 1, // how far things travel
    scale: SCALE[m.speed],
    press: reduced ? ('off' as const) : m.press,
    entrance: reduced ? ('off' as const) : m.entrance,
    opening: reduced ? ('off' as const) : m.opening,
    tabs: m.tabs && !reduced,
    shimmer: m.shimmer && !reduced,
    transition: reduced ? ('none' as const) : m.transition,
  };
}
