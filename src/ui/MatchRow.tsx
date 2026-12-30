import React, { memo, useEffect, useRef } from 'react';
import { Animated, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import type { Match } from '@/data/types';
import { Img } from './Img';
import { Press } from './Press';
import { T } from './Text';
import { colors, line } from '@/theme/tokens';
import { LiveDot } from './LiveDot';
import { fitName } from './names';
import { Beat } from './Motion';
import { loadMatchDetail } from '@/data/espn';
import { prime } from '@/data/kept';
import { Bell, BellRing } from 'lucide-react-native';
import { toggleReminder } from '@/services/reminders';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';

export const kickoffLabel = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function statusText(m: Match): { text: string; live: boolean } {
  if (m.off) return { text: m.off, live: false };
  if (m.status === 'live') return { text: m.clock || 'Live', live: true };
  if (m.status === 'halftime') return { text: 'HT', live: true };
  if (m.status === 'finished') return { text: 'FT', live: false };
  return { text: kickoffLabel(m.kickoff), live: false };
}

function Remind({ m }: { m: Match }) {
  const theme = useTheme();
  const on = useStore((s) => !!s.reminders[m.id]);
  const Icon = on ? BellRing : Bell;
  return (
    <Press onPress={() => void toggleReminder({ id: m.id, home: m.home.name, away: m.away.name, kickoff: m.kickoff }).catch(() => {})} hitSlop={8} accessibilityLabel={on ? 'Remove reminder' : 'Remind me'}>
      <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: line(0.07) }}>
        <Icon size={16} color={on ? theme.accentSoft : colors.inkDim} />
      </View>
    </Press>
  );
}

/** One match, the same on every list in the app. `date` adds the day, for lists that span several. */
export const MatchRow = memo(function MatchRow({ m, last, date }: { m: Match; last?: boolean; date?: boolean }) {
  const r = useRouter();
  const theme = useTheme();
  const density = useStore((s) => s.density);
  const flash = useRef(new Animated.Value(0)).current;
  const goals = (m.homeScore ?? 0) + (m.awayScore ?? 0);
  const before = useRef({ id: m.id, goals });
  // a score that moves while you are looking lights the row for a moment (not basketball, which never stops)
  useEffect(() => {
    const was = before.current;
    before.current = { id: m.id, goals };
    if (was.id !== m.id || goals <= was.goals || m.sport !== 'football') return;
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 1800, useNativeDriver: true, isInteraction: false }).start();
  }, [m.id, m.sport, goals, flash]);
  const { width } = useWindowDimensions();
  const open = m.status === 'scheduled' && !m.off && m.kickoff > Date.now();
  const chars = Math.floor((width - (open ? 224 : 180)) / 7.6); // room left beside the time, crest, score and bell
  const st = statusText(m);
  // "12:30 PM" is wider than the time column, so AM/PM goes on its own line
  const [time, half] = /^\d{1,2}[:.]\d{2}\s/.test(st.text) && !st.live ? st.text.split(/\s+/) : [st.text];
  const started = m.status !== 'scheduled';
  const lead = (m.homeScore ?? 0) - (m.awayScore ?? 0);
  const dim = (win: boolean) => (m.status === 'finished' && !win ? colors.inkDim : colors.ink);
  const small = { fontSize: 11, color: colors.inkDim };
  return (
    <Press
      onPress={() => {
        prime(`match:${m.id}`, () => loadMatchDetail(m.id, m.feed)); // starts loading while the page slides in
        r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } });
      }}
      scale={0.985}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: ROOM[density], paddingHorizontal: 10, borderBottomWidth: last ? 0 : 0.5, borderColor: line(0.08) }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.accent, opacity: flash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.28] }) }} />
        <View style={{ width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 2, borderRightWidth: 0.5, borderColor: line(0.12), marginRight: 12, paddingRight: 6 }}>
          {date ? <T k="caption" numberOfLines={1} style={small}>{new Date(m.kickoff).toLocaleDateString([], { day: '2-digit', month: '2-digit' })}</T> : null}
          <T k="caption" numberOfLines={1} style={{ fontSize: 12, color: st.live ? colors.live : colors.inkDim, fontFamily: 'Inter_600SemiBold' }}>{time}</T>
          {half ? <T k="caption" style={{ fontSize: 9.5, color: colors.inkFaint }}>{half}</T> : null}
          {st.live && !date ? <LiveDot /> : null}
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          {[{ t: m.home, s: m.homeScore, win: lead > 0 }, { t: m.away, s: m.awayScore, win: lead < 0 }].map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <Img uri={x.t.logo} size={18} label={x.t.name} />
              <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 13.5, color: dim(x.win) }}>{fitName(x.t, chars)}</T>
              {started ? (
                <Beat on={x.s} size={1.6}>
                  <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: st.live ? colors.live : dim(x.win), minWidth: 22, textAlign: 'right' }}>{x.s ?? '-'}</T>
                </Beat>
              ) : null}
            </View>
          ))}
        </View>
        {open ? <View style={{ marginLeft: 10 }}><Remind m={m} /></View> : null}
      </View>
    </Press>
  );
});

const ROOM = { compact: 4, comfortable: 8, roomy: 13 };
