import React from 'react';
import { View } from 'react-native';
import type { Leader, Row } from '@/data/espnStats';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img, PlayerImg } from './Img';
import { CountUp, Pop } from './Motion';
import { Press } from './Press';
import { T } from './Text';

/** The top of a competition page: badge, name and season. */
export function LeagueHero({ name, logo, season }: { name: string; logo?: string | null; season?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 }}>
      <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Img uri={logo} size={46} label={name} />
      </View>
      <View style={{ flex: 1 }}>
        <T k="title" numberOfLines={2} style={{ fontSize: 20, lineHeight: 24 }}>{name}</T>
        {season ? <T k="caption">{season} season</T> : null}
      </View>
    </View>
  );
}

/** Who is in front of the table. */
export function TopOfTable({ rows, single, onTeam }: { rows: Row[]; single: boolean; onTeam: (id: string) => void }) {
  const theme = useTheme();
  // a cup with several groups has no one leader, and nobody leads before a ball is kicked
  const [first, second] = single && rows[0]?.pts > 0 ? rows : [];
  if (!first) return null;
  const gap = second ? first.pts - second.pts : 0;
  return (
    <Press onPress={() => onTeam(first.id)} scale={0.98} style={{ marginBottom: 12 }}>
      <Glass kind="profile" variant="frost" radius={22} contentStyle={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Img uri={first.logo} size={36} label={first.name} />
        <View style={{ flex: 1 }}>
          <T k="caption" style={{ color: theme.accentSoft, fontSize: 11 }}>{gap > 0 ? `Top by ${gap} ${gap === 1 ? 'point' : 'points'}` : 'Top of the table'}</T>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{first.name}</T>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <CountUp value={first.pts} style={{ fontSize: 24 }} />
          <T k="caption" style={{ fontSize: 10, color: colors.inkFaint }}>pts</T>
        </View>
      </Glass>
    </Press>
  );
}

/** The top scorer or assister, set apart from the rest of the list. */
export function LeaderCard({ l, team, unit, onPress }: { l: Leader; team: string; unit: string; onPress: () => void }) {
  return (
    <Pop from={0.9} style={{ marginBottom: 12 }}>
      <Press onPress={onPress} scale={0.97}>
        <Glass kind="profile" variant="liquid" radius={26} contentStyle={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pop i={1} from={0.95}>
            <View style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: line(0.25) }}><PlayerImg name={l.name} size={68} /></View>
          </Pop>
          <View style={{ flex: 1 }}>
            <T k="headline" numberOfLines={2} style={{ fontSize: 17 }}>{l.name}</T>
            <T k="caption" numberOfLines={1}>{team}</T>
          </View>
          <View style={{ alignItems: 'center' }}>
            <CountUp value={l.value} style={{ fontSize: 32 }} />
            <T k="caption" style={{ fontSize: 10.5 }}>{unit}</T>
          </View>
        </Glass>
      </Press>
    </Pop>
  );
}
