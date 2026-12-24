import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { type TennisMatch, type Tour, tennisDay, tennisRankings } from '@/data/tennis';
import { useAsync } from '@/state/useAsync';
import { colors } from '@/theme/tokens';
import { Chips } from './Chips';
import { DateStrip, dayAt } from './DateStrip';
import { Glass } from './Glass';
import { Img } from './Img';
import { Press } from './Press';
import { Section } from './Screen';
import { Empty, ErrorCard, SkeletonList } from './Skeleton';
import { T } from './Text';

const LINE = 'rgba(255,255,255,0.08)';

function Match({ m, first, onWho }: { m: TennisMatch; first: boolean; onWho: (n: string) => void }) {
  return (
    <View style={{ padding: 14, gap: 6, borderTopWidth: first ? 0 : 0.5, borderColor: LINE }}>
      <T k="caption" style={{ fontSize: 10, color: m.state === 'in' ? colors.live : colors.inkFaint }}>{[m.round, m.state === 'pre' ? new Date(m.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : m.detail].filter(Boolean).join(' · ')}</T>
      {m.sides.map((s, i) => (
        <Press key={i} onPress={() => !s.name.includes('/') && onWho(s.name)} scale={0.99}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {s.flag ? <Img uri={s.flag} size={16} label={s.name} /> : <View style={{ width: 16 }} />}
            <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14, color: m.state === 'post' && !s.winner ? colors.inkDim : colors.ink }}>{s.name}</T>
            {s.sets.map((set, j) => (
              <T key={j} k="headline" style={{ width: 24, textAlign: 'center', fontSize: 14, color: set.won ? colors.ink : colors.inkDim }}>{set.games}{set.tiebreak != null ? <T k="caption" style={{ fontSize: 9 }}>{set.tiebreak}</T> : null}</T>
            ))}
          </View>
        </Press>
      ))}
    </View>
  );
}

export function TennisBlock() {
  const [tour, setTour] = useState<Tour>('atp');
  const [tab, setTab] = useState<'matches' | 'rankings'>('matches');
  const [offset, setOffset] = useState(0);
  const r = useRouter();
  const day = dayAt(offset);
  const matches = useAsync(() => tennisDay(tour, day), [tour, day.getTime()], { pollMs: offset === 0 ? 30000 : undefined, fresh: true });
  const ranks = useAsync(async () => (tab === 'rankings' ? tennisRankings(tour) : []), [tour, tab], { fresh: true });
  const onWho = (name: string) => r.push({ pathname: '/legend', params: { name: `${name} tennis` } } as never);
  return (
    <View style={{ marginTop: 14, gap: 12 }}>
      <Chips<Tour> items={[{ id: 'atp', label: 'ATP (men)' }, { id: 'wta', label: 'WTA (women)' }]} value={tour} onChange={setTour} />
      <Chips<'matches' | 'rankings'> items={[{ id: 'matches', label: 'Matches' }, { id: 'rankings', label: 'Rankings' }]} value={tab} onChange={setTab} />
      {tab === 'matches' ? (
        <>
          <DateStrip offset={offset} onChange={setOffset} />
          {!matches.data ? (matches.error && !matches.loading ? <ErrorCard message={matches.error} onRetry={matches.reload} /> : <SkeletonList rows={4} h={100} />) : matches.data.length ? matches.data.map((g) => (
            <Section key={g.title} title={g.title}>
              <Glass variant="frost" radius={26}>{g.matches.map((m, i) => <Match key={m.id} m={m} first={!i} onWho={onWho} />)}</Glass>
            </Section>
          )) : <Empty text="No matches on this day." />}
        </>
      ) : !ranks.data ? (ranks.error && !ranks.loading ? <ErrorCard message={ranks.error} onRetry={ranks.reload} /> : <SkeletonList rows={6} h={46} />) : ranks.data.length ? (
        <Glass variant="frost" radius={26}>
          {ranks.data.map((x, i) => (
            <Press key={x.name + i} onPress={() => onWho(x.name)} scale={0.99}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderColor: LINE }}>
                <T k="caption" style={{ width: 28 }}>{x.rank}</T>
                {x.flag ? <Img uri={x.flag} size={18} label={x.name} /> : null}
                <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{x.name}</T>
                <T k="headline" style={{ fontSize: 14 }}>{x.points}</T>
              </View>
            </Press>
          ))}
        </Glass>
      ) : <Empty text="No rankings published." />}
    </View>
  );
}
