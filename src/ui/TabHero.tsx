import React from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '@/theme/tokens';
import { CountUp, Pop, Rise } from './Motion';
import { Press } from './Press';
import { T } from './Text';

export type Stat = { label: string; value: number; color?: string; onPress?: () => void };

/** The tinted header card shared by the first tabs, matching the settings and search pages. */
export function TabHero({ tint, Icon, eyebrow, title, stats }: { tint: string; Icon: LucideIcon; eyebrow: string; title: string; stats?: Stat[] }) {
  return (
    <Pop from={0.94} style={{ marginBottom: 4 }}>
      <View style={{ padding: 16, gap: 14, borderRadius: 26, overflow: 'hidden', backgroundColor: `${tint}2B`, borderWidth: 1, borderColor: `${tint}66` }}>
        <Rise delay={80} by={30} style={{ position: 'absolute', right: -18, top: -20, opacity: 0.22 }}><Icon size={128} color={tint} /></Rise>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: tint }}>
            <Icon size={23} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <T k="caption" numberOfLines={1}>{eyebrow}</T>
            <T k="title" numberOfLines={2} style={{ fontSize: 22, lineHeight: 27 }}>{title}</T>
          </View>
        </View>
        {stats?.length ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {stats.map((s, i) => (
              <Pop key={s.label} i={i + 1} from={0.8} style={{ flex: 1 }}>
                <Press disabled={!s.onPress} onPress={s.onPress} scale={0.93}>
                  <View style={{ alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.22)' }}>
                    <CountUp value={s.value} style={{ fontSize: 21, color: s.color ?? '#fff' }} />
                    <T k="caption" numberOfLines={1} style={{ fontSize: 10.5, color: colors.inkDim }}>{s.label}</T>
                  </View>
                </Press>
              </Pop>
            ))}
          </View>
        ) : null}
      </View>
    </Pop>
  );
}
