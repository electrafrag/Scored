import React from 'react';
import { View } from 'react-native';
import type { Fixture } from '@/data/apisports';
import { Img } from './Img';
import { T } from './Text';
import { colors } from '@/theme/tokens';

export function FixtureRow({ f, last }: { f: Fixture; last?: boolean }) {
  const done = f.homeGoals != null && f.awayGoals != null;
  const d = new Date(f.date);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, gap: 10, borderBottomWidth: last ? 0 : 0.5, borderColor: 'rgba(255,255,255,0.08)' }}>
      <View style={{ width: 46 }}>
        <T k="caption" style={{ fontSize: 11 }}>{d.toLocaleDateString([], { day: 'numeric', month: 'short' })}</T>
        <T k="caption" style={{ fontSize: 10, color: colors.inkFaint }}>{done ? f.statusShort : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        {[{ t: f.home, g: f.homeGoals }, { t: f.away, g: f.awayGoals }].map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Img uri={x.t.logo} size={18} label={x.t.name} />
            <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{x.t.name}</T>
            <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15 }}>{x.g ?? ''}</T>
          </View>
        ))}
      </View>
    </View>
  );
}
