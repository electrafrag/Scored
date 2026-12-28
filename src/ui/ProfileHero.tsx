import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme/theme';
import { line } from '@/theme/tokens';
import { Glass } from './Glass';
import { T } from './Text';
import { CountUp, Pop, Rise } from './Motion';

export type Tile = { label: string; value: string | number };

/** The top of every player, driver and rider profile: picture, name, the shirt number behind it and the headline figures. */
export function ProfileHero({ photo, name, sub, number, tiles, children }: { photo: React.ReactNode; name: string; sub?: string; number?: string; tiles: Tile[]; children?: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Glass kind="profile" variant="liquid" radius={32}>
      <Svg width="100%" height={170} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="hero" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.colors[0]} stopOpacity="0.55" />
            <Stop offset="1" stopColor={theme.colors[1]} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#hero)" />
      </Svg>
      {number ? (
        <Rise delay={120} by={40} style={{ position: 'absolute', right: 8, top: 0 }}>
          <T k="display" numberOfLines={1} style={{ fontSize: 116, lineHeight: 130, color: line(0.1) }}>{number}</T>
        </Rise>
      ) : null}
      <View style={{ padding: 20, gap: 14, alignItems: 'center' }}>
        <Pop from={0.6}>
          <View style={{ padding: 4, borderRadius: 999, borderWidth: 2, borderColor: theme.accent }}>{photo}</View>
        </Pop>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <T k="title" numberOfLines={3} style={{ fontSize: 25, lineHeight: 30, textAlign: 'center' }}>{name}</T>
          {sub ? <T k="caption" numberOfLines={2} style={{ textAlign: 'center' }}>{sub}</T> : null}
        </View>
        {children}
        {tiles.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', alignSelf: 'stretch' }}>
            {tiles.map((t, i) => (
              <Pop key={t.label} i={i + 1} from={0.85} style={{ flexGrow: 1, flexBasis: '28%', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 16, backgroundColor: line(0.08) }}>
                <CountUp value={t.value} style={{ fontSize: 23 }} />
                <T k="caption" numberOfLines={2} style={{ fontSize: 10.5, lineHeight: 13, textAlign: 'center' }}>{t.label}</T>
              </Pop>
            ))}
          </View>
        ) : null}
      </View>
    </Glass>
  );
}
