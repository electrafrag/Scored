import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme/theme';

/** Fades content out under the status bar, so scrolled text never runs into the clock. */
export function TopScrim() {
  const { top } = useSafeAreaInsets();
  const { base } = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 12 }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={base} stopOpacity={1} />
            <Stop offset={top / (top + 12)} stopColor={base} stopOpacity={1} />
            <Stop offset="1" stopColor={base} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#scrim)" />
      </Svg>
    </View>
  );
}
