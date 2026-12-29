import React from 'react';
import { View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import type { Leader, Row } from '@/data/espnStats';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img, PlayerImg } from './Img';
import { CountUp, Pop, Rise } from './Motion';
import { Press } from './Press';
import { T } from './Text';

const GOLD = '#FFD54A';

/** The top of a competition page: badge, season, and who is in front. */
export function LeagueHero({ name, logo, rows, single, season, onTeam }: { name: string; logo?: string | null; rows: Row[]; single: boolean; season?: string; onTeam: (id: string) => void }) {
  const theme = useTheme();
  // a cup with several groups has no one leader, and nobody leads before a ball is kicked
  const [first, second] = single && rows[0]?.pts > 0 ? rows : [];
  const gap = first && second ? first.pts - second.pts : 0;
  return (
    <Glass kind="profile" variant="liquid" radius={28} style={{ marginBottom: 14 }} contentStyle={{ padding: 16, gap: 12 }}>
      <View style={{ position: 'absolute', right: -14, top: -16, opacity: 0.14 }}><Trophy size={104} color={theme.accentSoft} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pop from={0.4}><Img uri={logo} size={54} label={name} /></Pop>
        <Rise by={14} style={{ flex: 1 }}>
          <T k="title" numberOfLines={2} style={{ fontSize: 19, lineHeight: 23 }}>{name}</T>
          {season ? <T k="caption">{season} season</T> : null}
        </Rise>
      </View>
      {first ? (
        <Rise delay={140} by={18}>
          <Press onPress={() => onTeam(first.id)} scale={0.97}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: line(0.08), borderWidth: 1, borderColor: 'rgba(255,213,74,0.4)' }}>
              <Img uri={first.logo} size={36} label={first.name} />
              <View style={{ flex: 1 }}>
                <T k="caption" style={{ color: GOLD, fontSize: 11 }}>{gap > 0 ? `Top by ${gap} ${gap === 1 ? 'point' : 'points'}` : 'Top of the table'}</T>
                <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{first.name}</T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <CountUp value={first.pts} style={{ fontSize: 24 }} />
                <T k="caption" style={{ fontSize: 10, color: colors.inkFaint }}>pts</T>
              </View>
            </View>
          </Press>
        </Rise>
      ) : null}
    </Glass>
  );
}

/** The top scorer or assister, set apart from the rest of the list. */
export function LeaderCard({ l, team, unit, onPress }: { l: Leader; team: string; unit: string; onPress: () => void }) {
  return (
    <Pop from={0.9} style={{ marginBottom: 12 }}>
      <Press onPress={onPress} scale={0.97}>
        <Glass kind="profile" variant="liquid" radius={26} contentStyle={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pop i={1} from={0.5}>
            <View style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: GOLD }}><PlayerImg name={l.name} size={68} /></View>
          </Pop>
          <View style={{ flex: 1 }}>
            <T k="headline" numberOfLines={2} style={{ fontSize: 17 }}>{l.name}</T>
            <T k="caption" numberOfLines={1}>{team}</T>
          </View>
          <View style={{ alignItems: 'center' }}>
            <CountUp value={l.value} style={{ fontSize: 34, color: GOLD }} />
            <T k="caption" style={{ fontSize: 10.5 }}>{unit}</T>
          </View>
        </Glass>
      </Press>
    </Pop>
  );
}
