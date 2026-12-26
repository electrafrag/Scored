import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { loadMatchDetail } from '@/data/espn';
import { Prediction, points, summary } from '@/data/predict';
import { tr } from '@/i18n';
import { getState, patch, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { Empty } from '@/ui/Skeleton';
import { T } from '@/ui/Text';

/** Looks up the final score of every prediction whose match should be over. */
async function settle(): Promise<boolean> {
  let failed = false;
  const due = Object.values(getState().predictions).filter((p) => !p.result && Date.now() > p.kickoff + 100 * 60 * 1000);
  for (const p of due.slice(0, 20)) {
    try {
      const { match } = await loadMatchDetail(p.id, p.feed);
      const result = match.off ? ('void' as const) : match.status === 'finished' && match.homeScore != null && match.awayScore != null ? { h: match.homeScore, a: match.awayScore } : null;
      if (result) patch({ predictions: { ...getState().predictions, [p.id]: { ...p, result } } });
    } catch {
      failed = true;
    }
  }
  return failed;
}

export default function Predictions() {
  const all = useStore((s) => s.predictions);
  const theme = useTheme();
  const r = useRouter();
  const [note, setNote] = useState('');
  useEffect(() => {
    void settle().then((failed) => setNote(failed ? 'Some results could not be checked. They will be tried again next time.' : ''));
  }, []);
  const list = Object.values(all).sort((a, b) => b.kickoff - a.kickoff);
  const s = summary(list);
  const waiting = list.filter((p) => !p.result);
  const done = list.filter((p) => p.result);
  const row = (p: Prediction, i: number) => {
    const n = points(p);
    return (
      <Press key={p.id} onPress={() => r.push({ pathname: '/match/[id]', params: { id: p.id, feed: p.feed } })} scale={0.99}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
          <View style={{ flex: 1 }}>
            <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.home}</T>
            <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.away}</T>
            <T k="caption" numberOfLines={1}>{[p.league, new Date(p.kickoff).toLocaleDateString([], { day: 'numeric', month: 'short' })].join(' · ')}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T k="headline">{p.h}-{p.a}</T>
            <T k="caption">{p.result === 'void' ? 'Not played' : p.result ? `Final ${p.result.h}-${p.result.a}` : 'Waiting'}</T>
          </View>
          {n !== null ? <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: n ? theme.accentFill : line(0.08) }}><T k="headline" style={{ color: n ? '#fff' : colors.inkDim }}>{n}</T></View> : null}
        </View>
      </Press>
    );
  };
  return (
    <Screen back title={tr('Predictions')} subtitle="3 for the exact score, 1 for the right winner or draw">
      <Glass kind="profile" variant="liquid" radius={28} contentStyle={{ padding: 18, flexDirection: 'row' }}>
        {[['Points', s.total], ['Exact', s.exact], ['Streak', s.streak]].map(([l, v]) => (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <T k="num">{v}</T>
            <T k="caption">{l}</T>
          </View>
        ))}
      </Glass>
      {note ? <T k="caption" style={{ marginTop: 10, color: colors.warn }}>{note}</T> : null}
      {!list.length ? <View style={{ marginTop: 16 }}><Empty text="Open a football match that has not started and save your score." /></View> : null}
      {waiting.length ? <Section title="Waiting"><Glass variant="frost" radius={26}>{waiting.map(row)}</Glass></Section> : null}
      {done.length ? <Section title={tr('Results')}><Glass variant="frost" radius={26}>{done.map(row)}</Glass></Section> : null}
    </Screen>
  );
}
