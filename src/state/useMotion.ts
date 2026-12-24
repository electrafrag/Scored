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
    scale: SCALE[m.speed],
    press: m.press && !reduced,
    entrance: m.entrance && !reduced,
    tabs: m.tabs && !reduced,
    shimmer: m.shimmer && !reduced,
    transition: reduced ? ('none' as const) : m.transition,
  };
}
