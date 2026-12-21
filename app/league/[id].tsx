import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { league, leagueFixtures, leagueLogo, standings, topAssists, topScorers } from '@/data/apisports';
import { patch, toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { FixtureRow } from '@/ui/FixtureRow';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors } from '@/theme/tokens';

type Tab = 'table' | 'fixtures' | 'results' | 'scorers' | 'assists';

const zone = (d: string) => (/champions/i.test(d) ? '#34D399' : /europa|conference/i.test(d) ? '#38BDF8' : /relegation/i.test(d) ? '#F87171' : 'transparent');

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lid = Number(id);
  const r = useRouter();
  const [tab, setTab] = useState<Tab>('table');
  const [season, setSeason] = useState<number | undefined>(undefined);
  const favs = useStore((s) => s.favLeagues);
  const info = useAsync(() => league(lid), [lid]);
  const table = useAsync(() => (tab === 'table' ? standings(lid, season) : Promise.resolve(null)), [lid, season, tab]);
  const fx = useAsync(() => (tab === 'fixtures' || tab === 'results' ? leagueFixtures(lid, season) : Promise.resolve(null)), [lid, season, tab === 'fixtures' || tab === 'results']);
  const rank = useAsync(() => (tab === 'scorers' ? topScorers(lid, season) : tab === 'assists' ? topAssists(lid, season) : Promise.resolve(null)), [lid, season, tab]);
  const seasons = (info.data?.data?.seasons ?? []).slice(0, 6);
  const shownSeason = table.data?.season ?? fx.data?.season ?? rank.data?.season;
  const on = favs.includes(lid);
  const err = table.error ?? fx.error ?? rank.error;

  return (
    <Screen
      back
      title={info.data?.data?.name ?? 'League'}
      subtitle={[info.data?.data?.country, shownSeason ? `${shownSeason}/${String(shownSeason + 1).slice(2)}` : null].filter(Boolean).join(' · ')}
      right={<Img uri={info.data?.data?.logo ?? leagueLogo(lid)} size={40} label="L" />}
    >
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Chips<Tab> items={[{ id: 'table', label: 'Table' }, { id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, { id: 'scorers', label: 'Scorers' }, { id: 'assists', label: 'Assists' }]} value={tab} onChange={setTab} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10, gap: 10, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          {seasons.length > 1 && <Chips<number> items={seasons.map((y) => ({ id: y, label: `${y}/${String(y + 1).slice(2)}` }))} value={season ?? shownSeason ?? seasons[0]} onChange={setSeason} />}
        </View>
        <Press onPress={() => toggleLeague(lid)}>
          <Glass variant="flat" radius={999} tint={on ? 'rgba(139,92,246,0.55)' : undefined} contentStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            <T k="caption" style={{ color: '#fff' }}>{on ? 'Following' : 'Follow'}</T>
          </Glass>
        </Press>
      </View>

      <View style={{ marginTop: 18 }}>
        {err ? <ErrorCard message={err} onRetry={() => { table.reload(); fx.reload(); rank.reload(); }} /> : null}
        {!err && tab === 'table' && (table.loading && !table.data ? <SkeletonList rows={6} h={46} /> : table.data?.data.length ? table.data.data.map((g) => (
          <Glass key={g.name} variant="frost" radius={26} style={{ marginBottom: 14 }}>
            {g.name ? <T k="micro" style={{ padding: 16, paddingBottom: 4 }}>{g.name}</T> : null}
            <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 }}>
              <T k="micro" style={{ width: 28 }}>#</T>
              <T k="micro" style={{ flex: 1 }}>Team</T>
              {['P', 'W', 'D', 'L', 'GD', 'Pts'].map((h) => <T key={h} k="micro" style={{ width: h === 'GD' || h === 'Pts' ? 32 : 24, textAlign: 'center' }}>{h}</T>)}
            </View>
            {g.rows.map((row) => (
              <Press key={String(row.team.id)} onPress={() => r.push({ pathname: '/team/[id]', params: { id: String(row.team.id) } })} scale={0.99}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 0.5, borderColor: 'rgba(255,255,255,0.07)' }}>
                  <View style={{ width: 3, height: 22, borderRadius: 2, backgroundColor: zone(row.description), marginRight: 6 }} />
                  <T k="caption" style={{ width: 22 }}>{row.rank}</T>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Img uri={row.team.logo} size={20} label={row.team.name} />
                    <T k="headline" numberOfLines={1} style={{ fontSize: 13, flex: 1 }}>{row.team.name}</T>
                  </View>
                  {[row.played, row.win, row.draw, row.lose].map((v, i) => <T key={i} k="caption" style={{ width: 24, textAlign: 'center' }}>{v}</T>)}
                  <T k="caption" style={{ width: 32, textAlign: 'center' }}>{row.gf - row.ga}</T>
                  <T k="headline" style={{ width: 32, textAlign: 'center', fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold' }}>{row.points}</T>
                </View>
              </Press>
            ))}
          </Glass>
        )) : <Empty text="No table for this season." />)}

        {!err && (tab === 'fixtures' || tab === 'results') && (fx.loading && !fx.data ? <SkeletonList rows={6} h={58} /> : (() => {
          const all = fx.data?.data ?? [];
          const list = tab === 'results' ? all.filter((f) => f.homeGoals != null).reverse().slice(0, 40) : all.filter((f) => f.homeGoals == null).slice(0, 40);
          return list.length ? (
            <Glass variant="frost" radius={26}>{list.map((f, i) => <FixtureRow key={f.id} f={f} last={i === list.length - 1} />)}</Glass>
          ) : <Empty text={tab === 'results' ? 'No results yet.' : 'No upcoming fixtures in this season.'} />;
        })())}

        {!err && (tab === 'scorers' || tab === 'assists') && (rank.loading && !rank.data ? <SkeletonList rows={6} h={56} /> : rank.data?.data.length ? (
          <Glass variant="frost" radius={26}>
            {rank.data.data.map((p, i) => (
              <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: { id: String(p.id) } })} scale={0.99}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                  <T k="caption" style={{ width: 20 }}>{i + 1}</T>
                  <Img uri={p.photo} size={38} round label={p.name} fit="cover" />
                  <View style={{ flex: 1 }}>
                    <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
                    <T k="caption">{p.team.name}{p.apps != null ? ` · ${p.apps} apps` : ''}</T>
                  </View>
                  <T k="num" style={{ fontSize: 22, color: colors.ink }}>{p.value}</T>
                </View>
              </Press>
            ))}
          </Glass>
        ) : <Empty text="No data for this season." />)}
      </View>
    </Screen>
  );
}
