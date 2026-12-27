import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { type TennisMatch, type Tour, tennisDay, tennisRankings } from '@/data/tennis';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Chips } from './Chips';
import { DateStrip, dayAt } from './DateStrip';
import { Img, PlayerImg } from './Img';
import { Press } from './Press';
import { ColorRow, Entry, Podium } from './Podium';
import { Section } from './Screen';
import { Empty, ErrorCard, SkeletonList } from './Skeleton';
import { T } from './Text';


function Match({ m, onWho }: { m: TennisMatch; onWho: (n: string) => void }) {
  const theme = useTheme();
  const live = m.state === 'in';
  return (
    <View style={{ borderRadius: 20, padding: 12, gap: 8, backgroundColor: 'rgba(12,10,22,0.66)', borderWidth: live ? 1.5 : 0.5, borderColor: live ? colors.live : line(0.1) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T k="caption" style={{ fontSize: 11, color: theme.accentSoft }}>{m.round}</T>
        <T k="caption" style={{ fontSize: 11, color: live ? colors.live : colors.inkDim }}>{m.state === 'pre' ? new Date(m.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : m.detail}</T>
      </View>
      {m.sides.map((s, i) => {
        const lost = m.state === 'post' && !s.winner;
        return (
          <Press key={i} onPress={() => !s.name.includes('/') && onWho(s.name)} scale={0.99}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 3, height: 24, borderRadius: 2, backgroundColor: s.winner ? theme.accent : 'transparent' }} />
              {s.name.includes('/') || s.name === 'To be decided' ? null : <PlayerImg name={s.name} sport="tennis" size={30} />}
              {s.flag ? <Img uri={s.flag} size={16} label={s.name} /> : null}
              <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14, color: lost ? colors.inkDim : '#fff' }}>{s.name}</T>
              {s.sets.map((set, j) => (
                <View key={j} style={{ width: 27, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: set.won ? theme.accentFill : 'rgba(255,255,255,0.07)' }}>
                  <T k="headline" style={{ fontSize: 14, color: set.won ? '#fff' : colors.inkDim }}>{set.games}{set.tiebreak != null ? <T k="caption" style={{ fontSize: 8 }}>{set.tiebreak}</T> : null}</T>
                </View>
              ))}
            </View>
          </Press>
        );
      })}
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
              <View style={{ gap: 8 }}>{g.matches.map((m) => <Match key={m.id} m={m} onWho={onWho} />)}</View>
            </Section>
          )) : <Empty text="No matches on this day." />}
        </>
      ) : !ranks.data ? (ranks.error && !ranks.loading ? <ErrorCard message={ranks.error} onRetry={ranks.reload} /> : <SkeletonList rows={6} h={54} />) : ranks.data.length ? (() => {
        const lead = Number(ranks.data[0].points) || 1;
        const entries: Entry[] = ranks.data.map((x, i) => {
          const moved = x.previous ? x.previous - x.rank : 0;
          return {
            key: x.name + i,
            rank: x.rank,
            name: x.name,
            sub: moved > 0 ? `Up ${moved}` : moved < 0 ? `Down ${-moved}` : '',
            value: x.points,
            color: tour === 'atp' ? '#4FA8FF' : '#D071FF',
            face: <PlayerImg name={x.name} sport="tennis" size={38} />,
            onPress: () => onWho(x.name),
          };
        });
        return (
          <View style={{ gap: 7 }}>
            <Podium items={entries.slice(0, 3).map((e) => ({ ...e, sub: undefined }))} />
            {entries.map((e) => <ColorRow key={e.key} e={e} share={Number(e.value) / lead} />)}
          </View>
        );
      })() : <Empty text="No rankings published." />}
    </View>
  );
}
