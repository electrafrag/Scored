import { useEffect } from 'react';
import { Animated } from 'react-native';

/** One animation shared by every copy of something, running only while at least one is mounted. */
export function makeLoop(build: (v: Animated.Value) => Animated.CompositeAnimation) {
  const value = new Animated.Value(0);
  let users = 0;
  let running: Animated.CompositeAnimation | null = null;
  return function useShared(on = true) {
    useEffect(() => {
      if (!on) return;
      if (users++ === 0) {
        running = Animated.loop(build(value));
        running.start();
      }
      return () => {
        if (--users === 0) {
          running?.stop();
          value.setValue(0);
        }
      };
    }, [on]);
    return value;
  };
}
