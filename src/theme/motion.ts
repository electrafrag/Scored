import { Easing } from 'react-native';

/** One set of timings for the whole app, in milliseconds. Multiply by the chosen speed. */
export const DUR = { press: 80, quick: 160, base: 240, slow: 420 };
export const EASE = Easing.bezier(0.22, 1, 0.36, 1); // quick to leave, gentle to land
/** A spring that settles without bouncing. */
export const SPRING = { stiffness: 420, damping: 38, mass: 0.7 };
