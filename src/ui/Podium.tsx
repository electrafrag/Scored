import React from 'react';
import { View } from 'react-native';
import { colors, line } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';
import { Enter } from './Enter';
import { Fill, Pop, Rise } from './Motion';

export type Entry = { key: string; rank: string | number; name: string; sub?: string; value?: string | number; note?: string; color: string; face?: React.ReactNode; onPress?: () => void };

// team colours as each championship is usually drawn; anything unlisted gets a steady colour from its name
const TEAMS: [RegExp, string][] = [
  [/mercedes/i, '#27F4D2'], [/ferrari/i, '#E8002D'], [/^rb\b|racing bulls|alphatauri|toro rosso/i, '#6692FF'], [/trackhouse/i, '#9B5CFF'],
  [/ktm|tech3/i, '#FF6600'], [/red bull/i, '#3671C6'], [/mclaren/i, '#FF8000'], [/alpine|renault/i, '#FF87BC'], [/haas/i, '#B6BABD'],
  [/audi|sauber/i, '#F50537'], [/williams/i, '#64C4FF'], [/aston/i, '#229971'], [/cadillac/i, '#C7A260'], [/aprilia/i, '#8E44AD'],
  [/vr46/i, '#D7F000'], [/gresini/i, '#7EC8E3'], [/ducati/i, '#CC1F1F'], [/honda|lcr/i, '#E4002B'], [/yamaha/i, '#2457C5'], [/lotus/i, '#C9A227'],
];
export function teamColor(name: string): string {
  const hit = TEAMS.find(([re]) => re.test(name));
  if (hit) return hit[1];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h}, 70%, 62%)`;
}
export const shortTeam = (name: string) => name.replace(/ (F1|MotoGP) Team$/i, '');

/** First three as steps, the winner in the middle and tallest. */
export function Podium({ items }: { items: Entry[] }) {
  const order = [items[1], items[0], items[2]];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {order.map((e, i) => (e ? (
        <Press key={e.key} onPress={e.onPress} style={{ flex: 1 }} scale={0.97}>
          <View style={{ alignItems: 'center', gap: 6, paddingTop: 12 }}>
            {e.face ? <Pop i={i === 1 ? 4 : i === 0 ? 2 : 3}>{e.face}</Pop> : null}
            <T k="headline" numberOfLines={2} style={{ fontSize: 12.5, textAlign: 'center', minHeight: 34 }}>{e.name}</T>
            {e.sub ? <T k="caption" numberOfLines={1} style={{ fontSize: 10 }}>{e.sub}</T> : null}
            <Rise delay={i === 1 ? 180 : i === 0 ? 60 : 120} style={{ alignSelf: 'stretch' }}>
            <View style={{ height: i === 1 ? 92 : i === 0 ? 72 : 60, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: 'rgba(12,10,22,0.72)', borderTopWidth: 4, borderColor: e.color }}>
              <T k="num" style={{ fontSize: i === 1 ? 26 : 21, color: '#fff' }}>{e.value ?? e.rank}</T>
              <T k="caption" style={{ fontSize: 10, color: e.color }}>{e.note ?? `P${e.rank}`}</T>
            </View>
            </Rise>
          </View>
        </Press>
      ) : <View key={i} style={{ flex: 1 }} />))}
    </View>
  );
}

/** One line of a table: its own panel with the team's colour down the side and, optionally, a bar of its share. */
export function ColorRow({ e, share }: { e: Entry; share?: number }) {
  return (
    <Enter i={Math.max(0, (Number(e.rank) || 1) - 1)} limit={12}>
    <Press onPress={e.onPress} scale={0.99}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 9, paddingRight: 14, borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(12,10,22,0.62)', borderWidth: 0.5, borderColor: line(0.1) }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: e.color }} />
        <T k="headline" style={{ width: 30, marginLeft: 8, textAlign: 'center', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: colors.inkDim }}>{e.rank}</T>
        {e.face}
        <View style={{ flex: 1, gap: 2 }}>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14, color: '#fff' }}>{e.name}</T>
          {e.sub ? <T k="caption" numberOfLines={1} style={{ fontSize: 11 }}>{e.sub}</T> : null}
          {share !== undefined ? (
            <View style={{ height: 3, borderRadius: 2, marginTop: 3, backgroundColor: 'rgba(255,255,255,0.1)' }}>
              <Fill i={Number(e.rank) || 0} style={{ height: 3, borderRadius: 2, width: `${Math.max(0, Math.min(1, share)) * 100}%`, backgroundColor: e.color }} />
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 16, color: '#fff' }}>{e.value}</T>
          {e.note ? <T k="caption" style={{ fontSize: 10 }}>{e.note}</T> : null}
        </View>
      </View>
    </Press>
    </Enter>
  );
}
