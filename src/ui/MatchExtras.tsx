import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, BellRing, CalendarPlus, Minus, Plus, Share2 } from 'lucide-react-native';
import type { Match } from '@/data/types';
import { points } from '@/data/predict';
import { tr } from '@/i18n';
import { addToCalendar } from '@/services/native';
import { toggleReminder } from '@/services/reminders';
import { patch, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Press } from './Press';
import { ShareCard } from './ShareCard';
import { T } from './Text';

/** Under the score: a reminder and a prediction before kick-off, a share card afterwards. */
export function MatchExtras({ m }: { m: Match }) {
  const theme = useTheme();
  const r = useRouter();
  const saved = useStore((s) => s.predictions[m.id]);
  const reminder = useStore((s) => !!s.reminders[m.id]);
  const [h, setH] = useState(saved?.h ?? 1);
  const [a, setA] = useState(saved?.a ?? 0);
  const [msg, setMsg] = useState('');
  const [card, setCard] = useState(false);
  const all = useStore((s) => s.predictions);
  const open = m.status === 'scheduled' && !m.off && m.kickoff > Date.now();
  const football = m.sport === 'football';
  const same = saved && saved.h === h && saved.a === a;

  const save = () => {
    if (m.kickoff <= Date.now()) return setMsg('The match has started, so predictions are closed.');
    patch({ predictions: { ...all, [m.id]: { id: m.id, feed: m.feed, league: m.league, home: m.home.name, away: m.away.name, kickoff: m.kickoff, h, a, made: Date.now() } } });
    setMsg('');
  };

  const pill = (Icon: typeof Bell, label: string, onPress: () => void, on?: boolean) => (
    <Press onPress={onPress} style={{ flex: 1 }} accessibilityRole="button">
      <Glass variant="liquid" radius={999} tint={on ? 'accent' : undefined} contentStyle={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 }}>
        <Icon size={16} color={on ? '#fff' : colors.ink} />
        <T k="headline" style={{ fontSize: 13, color: on ? '#fff' : colors.ink }}>{tr(label)}</T>
      </Glass>
    </Press>
  );
  const stepper = (value: number, set: (n: number) => void, name: string) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <T k="caption" numberOfLines={1}>{name}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Press onPress={() => set(Math.max(0, value - 1))} accessibilityLabel={`Fewer goals for ${name}`} hitSlop={8}><Minus size={20} color={colors.inkDim} /></Press>
        <T k="num" style={{ minWidth: 30, textAlign: 'center' }}>{value}</T>
        <Press onPress={() => set(Math.min(15, value + 1))} accessibilityLabel={`More goals for ${name}`} hitSlop={8}><Plus size={20} color={colors.inkDim} /></Press>
      </View>
    </View>
  );
  const marked = saved ? points(saved) : null;

  return (
    <View style={{ marginTop: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {open ? pill(reminder ? BellRing : Bell, reminder ? 'Reminder set' : 'Remind me', () => void toggleReminder({ id: m.id, home: m.home.name, away: m.away.name, kickoff: m.kickoff }).then((e) => setMsg(e ?? '')).catch(() => setMsg('Could not set the reminder.')), reminder) : null}
        {open ? pill(CalendarPlus, 'Calendar', () => void addToCalendar(m).then((ok) => setMsg(ok ? '' : 'No calendar app was found.'), () => setMsg('Could not open the calendar.'))) : null}
        {m.status !== 'scheduled' ? pill(Share2, 'Share result', () => setCard(true)) : null}
      </View>
      {football && open ? (
        <Glass kind="match" variant="frost" radius={24} contentStyle={{ padding: 16, gap: 12 }}>
          <T k="headline" style={{ textAlign: 'center' }}>{tr('Your prediction')}</T>
          <View style={{ flexDirection: 'row' }}>{stepper(h, setH, m.home.name)}{stepper(a, setA, m.away.name)}</View>
          <Press onPress={save} disabled={!!same}>
            <View style={{ paddingVertical: 11, borderRadius: 999, alignItems: 'center', backgroundColor: same ? line(0.08) : theme.accentFill }}>
              <T k="headline" style={{ fontSize: 13, color: same ? colors.inkDim : '#fff' }}>{same ? `Saved: ${h}-${a}` : tr('Save')}</T>
            </View>
          </Press>
        </Glass>
      ) : football && saved ? (
        <Press onPress={() => r.push('/predictions' as never)}>
          <T k="caption" style={{ textAlign: 'center', color: theme.accentSoft }}>{`${tr('Your prediction')}: ${saved.h}-${saved.a}${marked === null ? '' : `, ${marked} points`}`}</T>
        </Press>
      ) : null}
      {msg ? <T k="caption" style={{ textAlign: 'center', color: colors.warn }}>{msg}</T> : null}
      {card ? <ShareCard data={{ top: m.league, big: `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`, lines: [m.home.name, 'v', m.away.name], foot: `${new Date(m.kickoff).toLocaleDateString()}  Scored` }} onClose={() => setCard(false)} /> : null}
    </View>
  );
}
