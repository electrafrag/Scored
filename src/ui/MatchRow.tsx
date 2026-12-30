import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import type { Match } from '@/data/types';
import { Img } from './Img';
import { Press } from './Press';
import { T } from './Text';
import { colors, line } from '@/theme/tokens';
import { LiveDot } from './LiveDot';
import { fitName } from './names';
import { Beat } from './Motion';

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
  const { width } = useWindowDimensions();
  const chars = Math.floor((width - 170) / 7.6); // room left beside the time, crest and score
  const st = statusText(m);
  // "12:30 PM" is wider than the time column, so AM/PM goes on its own line
  const [time, half] = /^\d{1,2}[:.]\d{2}\s/.test(st.text) && !st.live ? st.text.split(/\s+/) : [st.text];
  const started = m.status !== 'scheduled';
  const lead = (m.homeScore ?? 0) - (m.awayScore ?? 0);
  const dim = (win: boolean) => (m.status === 'finished' && !win ? colors.inkDim : colors.ink);
  return (
    <Press onPress={() => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } })} scale={0.985}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14, borderBottomWidth: last ? 0 : 0.5, borderColor: line(0.08) }}>
        <View style={{ width: 46, alignItems: 'flex-start' }}>
          {st.live ? <LiveDot /> : null}
          <T k="caption" style={{ color: st.live ? colors.live : colors.inkDim, fontFamily: 'Inter_600SemiBold' }}>{time}</T>
          {half ? <T k="caption" style={{ fontSize: 10, color: colors.inkFaint }}>{half}</T> : null}
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          {[{ t: m.home, s: m.homeScore, win: lead > 0 }, { t: m.away, s: m.awayScore, win: lead < 0 }].map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <Img uri={x.t.logo} size={18} label={x.t.name} />
              <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 13.5, color: dim(x.win) }}>{fitName(x.t, chars)}</T>
              <Beat on={x.s} size={1.6}>
                <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: st.live ? colors.ink : dim(x.win), minWidth: 22, textAlign: 'right' }}>{started ? x.s ?? '-' : ''}</T>
              </Beat>
            </View>
          ))}
        </View>
      </View>
    </Press>
  );
}
