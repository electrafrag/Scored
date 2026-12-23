import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Match } from '@/data/types';
import { Img } from './Img';
import { Press } from './Press';
import { T } from './Text';
import { colors } from '@/theme/tokens';
import { LiveDot } from './LiveDot';

export const kickoffLabel = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function statusText(m: Match): { text: string; live: boolean } {
  if (m.off) return { text: m.off, live: false };
  if (m.status === 'live') return { text: m.clock || 'Live', live: true };
  if (m.status === 'halftime') return { text: 'HT', live: true };
  if (m.status === 'finished') return { text: 'FT', live: false };
  return { text: kickoffLabel(m.kickoff), live: false };
}

export function MatchRow({ m, last }: { m: Match; last?: boolean }) {
  const r = useRouter();
  const st = statusText(m);
  const started = m.status !== 'scheduled';
  const lead = (m.homeScore ?? 0) - (m.awayScore ?? 0);
  const dim = (win: boolean) => (m.status === 'finished' && !win ? colors.inkDim : colors.ink);
  return (
    <Press onPress={() => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } })} scale={0.985}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 0.5, borderColor: 'rgba(255,255,255,0.08)' }}>
        <View style={{ width: 52, alignItems: 'flex-start' }}>
          {st.live ? <LiveDot /> : null}
          <T k="caption" style={{ color: st.live ? colors.live : colors.inkDim, fontFamily: 'Inter_600SemiBold' }}>{st.text}</T>
        </View>
        <View style={{ flex: 1, gap: 9 }}>
          {[{ t: m.home, s: m.homeScore, win: lead > 0 }, { t: m.away, s: m.awayScore, win: lead < 0 }].map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Img uri={x.t.logo} size={22} label={x.t.name} />
              <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 15, color: dim(x.win) }}>{x.t.name}</T>
              <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 17, color: st.live ? colors.ink : dim(x.win), minWidth: 22, textAlign: 'right' }}>{started ? x.s ?? '-' : ''}</T>
            </View>
          ))}
        </View>
      </View>
    </Press>
  );
}
