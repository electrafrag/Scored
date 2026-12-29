import React from 'react';
import { View } from 'react-native';
import { line } from '@/theme/tokens';
import { Glass } from './Glass';
import { CountUp } from './Motion';
import { Press } from './Press';
import { T } from './Text';

export type Stat = { label: string; value: number; color?: string; onPress?: () => void };

/** The top of the first tabs: a large title and, under it, the figures for the day. */
export function TabHero({ eyebrow, title, stats }: { eyebrow: string; title: string; stats?: Stat[] }) {
  return (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <View>
        <T k="caption">{eyebrow}</T>
        <T k="display" numberOfLines={2}>{title}</T>
      </View>
      {stats?.length ? (
        <Glass variant="frost" radius={18} contentStyle={{ flexDirection: 'row', paddingVertical: 12 }}>
          {stats.map((s, i) => (
            <Press key={s.label} disabled={!s.onPress} onPress={s.onPress} scale={0.98} style={{ flex: 1 }}>
              <View style={{ alignItems: 'center', borderLeftWidth: i ? 0.5 : 0, borderColor: line(0.14) }}>
                <CountUp value={s.value} style={{ fontSize: 20, ...(s.color ? { color: s.color } : null) }} />
                <T k="caption" numberOfLines={1} style={{ fontSize: 10.5 }}>{s.label}</T>
              </View>
            </Press>
          ))}
        </Glass>
      ) : null}
    </View>
  );
}
