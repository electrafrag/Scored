import React from 'react';
import { View } from 'react-native';
import { useTheme, rgba } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img } from './Img';
import { Press } from './Press';
import { Enter } from './Enter';
import { T } from './Text';

export type Column = { label: string; width: number; strong?: boolean };
export type StandingRow = {
  key: string;
  rank: string | number;
  name: string;
  sub?: string;
  logo?: string | null; // undefined leaves the picture out, null shows initials
  face?: React.ReactNode;
  values: (string | number)[];
  zone?: string | null; // hex colour of a qualification or relegation place
  after?: React.ReactNode;
  onPress?: () => void;
  on?: boolean; // picked out, such as the two sides of the open match
};

/** One table design for every sport: rank badge, name with a detail line, then aligned number columns. */
export function Standings({ title, nameLabel, columns, rows }: { title?: string; nameLabel: string; columns: Column[]; rows: StandingRow[] }) {
  const theme = useTheme();
  return (
    <Glass kind="table" variant="frost" radius={24} contentStyle={{ paddingBottom: 4 }}>
      {title ? <T k="title" style={{ fontSize: 16, paddingHorizontal: 14, paddingTop: 14 }}>{title}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: line(0.12) }}>
        <T k="micro" style={{ width: 34, textAlign: 'center' }}>#</T>
        <T k="micro" style={{ flex: 1, marginLeft: 8 }}>{nameLabel}</T>
        {columns.map((c) => <T key={c.label} k="micro" style={{ width: c.width, textAlign: 'right' }}>{c.label}</T>)}
      </View>
      {rows.map((row, i) => {
        const lead = String(row.rank) === '1';
        const marked = row.on ?? false;
        const zone = row.zone && /^#[0-9a-f]{6}$/i.test(row.zone) ? row.zone : null;
        return (
          <Enter key={row.key} i={i} limit={12}>
          <Press onPress={row.onPress} disabled={!row.onPress} scale={0.99}>
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: marked ? rgba(theme.accent, 0.3) : lead && row.on === undefined ? rgba(theme.accent, 0.16) : i % 2 ? line(0.035) : 'transparent' }}>
              <View style={{ width: 34, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: zone ? rgba(zone, 0.24) : lead ? theme.accentFill : line(0.07), borderWidth: zone ? 1 : 0, borderColor: zone ? rgba(zone, 0.8) : 'transparent' }}>
                <T k="headline" style={{ fontSize: 12, color: colors.ink }}>{row.rank}</T>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, marginLeft: 8 }}>
                {row.face ?? (row.logo !== undefined ? <Img uri={row.logo ?? undefined} size={24} label={row.name} /> : null)}
                <View style={{ flex: 1 }}>
                  <T k="headline" numberOfLines={1} style={{ fontSize: 13.5 }}>{row.name}</T>
                  {row.sub ? <T k="caption" numberOfLines={1} style={{ fontSize: 10.5, lineHeight: 14 }}>{row.sub}</T> : null}
                  {row.after}
                </View>
              </View>
              {columns.map((c, j) => (
                <T key={c.label} k={c.strong ? 'headline' : 'caption'} numberOfLines={1} style={[{ width: c.width, textAlign: 'right', fontVariant: ['tabular-nums'] }, c.strong && { fontSize: 15, fontFamily: 'SpaceGrotesk_700Bold' }]}>{row.values[j]}</T>
              ))}
            </View>
          </Press>
          </Enter>
        );
      })}
    </Glass>
  );
}
