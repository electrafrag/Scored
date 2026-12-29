import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme/theme';
import { line } from '@/theme/tokens';
import { Glass } from './Glass';
import { T } from './Text';
import { CountUp, Fill, Pop, Rise } from './Motion';

export type Tile = { label: string; value: string | number };

/** The top of every player, driver and rider profile: picture beside the name, then the headline figures in one row. */
export function ProfileHero({ photo, name, sub, number, tiles, children }: { photo: React.ReactNode; name: string; sub?: string; number?: string; tiles: Tile[]; children?: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Glass kind="profile" variant="liquid" radius={28}>
      <Svg width="100%" height={130} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.colors[0]} stopOpacity="0.45" />
            <Stop offset="1" stopColor={theme.colors[1]} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#hero)" />
      </Svg>
      {number ? (
        <Rise delay={120} by={30} style={{ position: 'absolute', right: 10, top: -6 }}>
          <T k="display" numberOfLines={1} style={{ fontSize: 92, lineHeight: 108, color: line(0.09) }}>{number}</T>
        </Rise>
      ) : null}
      <View style={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pop from={0.96}>
            <View style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: theme.accent }}>{photo}</View>
          </Pop>
          <Rise delay={60} by={14} style={{ flex: 1, gap: 4 }}>
            <T k="title" numberOfLines={3} style={{ fontSize: 22, lineHeight: 26 }}>{name}</T>
            {sub ? <T k="caption" numberOfLines={2}>{sub}</T> : null}
            <Fill style={{ width: 34, height: 3, borderRadius: 2, marginTop: 2, backgroundColor: theme.accent }} />
          </Rise>
        </View>
        {children}
        {tiles.length ? (
          <View style={{ flexDirection: 'row', borderRadius: 18, backgroundColor: line(0.07), paddingVertical: 10 }}>
            {tiles.slice(0, 3).map((t, i) => (
              <Pop key={t.label} i={i + 1} from={0.96} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6, borderLeftWidth: i ? 0.5 : 0, borderColor: line(0.14) }}>
                <CountUp value={t.value} style={{ fontSize: 21 }} />
                <T k="caption" numberOfLines={2} style={{ fontSize: 10.5, lineHeight: 13, textAlign: 'center' }}>{t.label}</T>
              </Pop>
            ))}
          </View>
        ) : null}
      </View>
    </Glass>
  );
}
