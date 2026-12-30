import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { HeartPulse, MapPin } from 'lucide-react-native';
import { type Fixture, type SquadMember, teamPage } from '@/data/espnStats';
import { toggleTeam, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { money, valuesDate } from '@/data/lineupInfo';
import { Page } from '@/ui/Page';
import { teamTint } from '@/ui/MatchBackdrop';
import { useTheme } from '@/theme/theme';
import { Slide } from '@/ui/Tabs';
import { CountUp, Pop } from '@/ui/Motion';
import { Enter } from '@/ui/Enter';
import { FollowButton } from '@/ui/FollowButton';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { TeamOverview } from '@/ui/TeamOverview';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors, line } from '@/theme/tokens';

type Tab = 'overview' | 'fixtures' | 'results' | 'squad' | 'injuries';
const GROUPS = [
  { key: 'G', title: 'Goalkeepers' },
  { key: 'D', title: 'Defenders' },
  { key: 'M', title: 'Midfielders' },
  { key: 'F', title: 'Forwards' },
  { key: '', title: 'Others' },
];
const groupOf = (p: SquadMember) => (/^[GDMF]/.test(p.pos) ? p.pos[0] : '');
const short = (d: string | number) => new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short' });

function FixtureLine({ f, last, onPress }: { f: Fixture; last: boolean; onPress: () => void }) {
  const d = new Date(f.date);
  return (
    <Press onPress={onPress} scale={0.99}>
      <View style={{ paddingVertical: 11, paddingHorizontal: 16, gap: 6, borderBottomWidth: last ? 0 : 0.5, borderColor: line(0.08) }}>
        {f.league ? <T k="micro" numberOfLines={1} style={{ fontSize: 9 }}>{f.league}</T> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 48 }}>
            <T k="caption" style={{ fontSize: 11 }}>{short(f.date)}</T>
            <T k="caption" style={{ fontSize: 10, color: f.live ? colors.live : colors.inkFaint }}>{f.live ? 'LIVE' : f.done ? 'FT' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {[f.home, f.away].map((x, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Img uri={x.logo} size={18} label={x.name} />
                <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{x.name}</T>
                <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15 }}>{f.done || f.live ? x.score ?? '' : ''}</T>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Press>
  );
}

function PlayerLine({ p, first, right, sub, onPress, i = 0 }: { p: SquadMember; first: boolean; right: React.ReactNode; sub: string; onPress: () => void; i?: number }) {
  return (
    <Enter i={i} limit={10}>
    <Press onPress={onPress} scale={0.99}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingHorizontal: 14, borderTopWidth: first ? 0 : 0.5, borderColor: line(0.07) }}>
        <PlayerImg name={p.name} direct={p.photo} age={p.age} size={44} />
        <View style={{ flex: 1 }}>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
          <T k="caption" numberOfLines={2}>{sub}</T>
        </View>
        {right}
      </View>
    </Press>
    </Enter>
  );
}

export default function TeamScreen() {
  const { id, league = 'all' } = useLocalSearchParams<{ id: string; league?: string }>();
  const r = useRouter();
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('overview');
  const favTeams = useStore((s) => s.favTeams);
  const q = useAsync(() => teamPage(league, id), [league, id], { keep: `team:${league}:${id}` });
  const t = q.data;
  const following = favTeams.some((x) => String(x.id) === String(id));
  const upcoming = (t?.fixtures ?? []).filter((f) => !f.done && (f.live || f.date > Date.now() - 4 * 3600_000));
  const results = (t?.fixtures ?? []).filter((f) => f.done).reverse();
  const hurt = (t?.squad ?? []).filter((p) => p.injury);
  const openPlayer = (pid: string) => r.push({ pathname: '/player/[id]', params: { id: pid } });
  const openMatch = (f: Fixture) => r.push({ pathname: '/match/[id]', params: { id: f.id, feed: `soccer/${f.leagueSlug}` } });
  const worth = (t?.squad ?? []).reduce((n, p) => n + (p.value ?? 0), 0);
  const stats: { label: string; value: string | number; format?: (n: number) => string }[] = [
    ...(t?.record ? [{ label: 'Record', value: t.record }] : []),
    ...(worth ? [{ label: 'Squad value', value: worth, format: money }] : []),
    ...(t?.squad.length ? [{ label: 'Players', value: t.squad.length }] : []),
  ];
  const list = tab === 'fixtures' ? upcoming.slice(0, 20) : results.slice(0, 25);

  return (
    <Page<Tab>
      page="teams"
      tint={[teamTint(t ?? {}, theme.colors[0]), teamTint({ color: t?.alt }, theme.colors[1])]}
      onRefresh={q.reload}
      right={t ? <FollowButton compact on={following} onPress={() => toggleTeam({ id, name: t.name, logo: t.logo, source: 'espn', league: t.league })} /> : undefined}
      compact={t ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Img uri={t.logo} size={24} label={t.name} />
          <T k="headline" numberOfLines={1} style={{ flexShrink: 1 }}>{t.name}</T>
        </View>
      ) : null}
      hero={t ? (
          <Enter>
            <Glass kind="profile" variant="liquid" radius={28} contentStyle={{ padding: 16, gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Pop from={0.96}><Img uri={t.logo} size={68} label={t.name} /></Pop>
                <View style={{ flex: 1, gap: 4 }}>
                  <T k="title" numberOfLines={2} style={{ fontSize: 21, lineHeight: 25 }}>{t.name}</T>
                  {t.standing ? <T k="caption" numberOfLines={1}>{t.standing}</T> : null}
                  {t.venue ? (
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <MapPin size={13} color={colors.inkDim} />
                      <T k="caption" numberOfLines={1} style={{ flex: 1 }}>{t.venue}</T>
                    </View>
                  ) : null}
                </View>
              </View>
              {stats.length ? (
                <View style={{ flexDirection: 'row', borderRadius: 18, backgroundColor: line(0.07), paddingVertical: 10 }}>
                  {stats.map((x, i) => (
                    <Pop key={x.label} i={i + 1} from={0.96} style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6, borderLeftWidth: i ? 0.5 : 0, borderColor: line(0.14) }}>
                      <CountUp value={x.value} format={x.format} style={{ fontSize: 17 }} />
                      <T k="caption" numberOfLines={1} style={{ fontSize: 10.5 }}>{x.label}</T>
                    </Pop>
                  ))}
                </View>
              ) : null}
            </Glass>
          </Enter>
      ) : null}
      tabs={t ? [{ id: 'overview', label: 'Overview' }, { id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, { id: 'squad', label: 'Squad' }, { id: 'injuries', label: `Injuries${hurt.length ? ` (${hurt.length})` : ''}` }] : undefined}
      tab={tab}
      onTab={setTab}
    >
      {!t ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={110} />) : (
        <>
          <Slide at={tab} order={['overview', 'fixtures', 'results', 'squad', 'injuries']} >
            {tab === 'overview' ? <TeamOverview t={t} onMatch={openMatch} onPlayer={openPlayer} /> : null}
            {(tab === 'fixtures' || tab === 'results') && (list.length ? (
              <Enter key={tab}>
                <Glass kind="match" variant="frost" radius={26}>{list.map((f, i) => <FixtureLine key={f.id} f={f} last={i === list.length - 1} onPress={() => openMatch(f)} />)}</Glass>
              </Enter>
            ) : <Empty text={tab === 'fixtures' ? 'No upcoming matches published.' : 'No results published yet.'} />)}
            {tab === 'squad' && t.squad.length ? (
              <T k="caption" style={{ marginBottom: 12, marginLeft: 4, fontSize: 10.5 }}>Values are Transfermarkt estimates from an open copy{valuesDate ? ` (${valuesDate})` : ''}; a dash means none is listed.</T>
            ) : null}
            {tab === 'squad' && (t.squad.length ? GROUPS.map((g, gi) => {
              const ps = t.squad.filter((p) => groupOf(p) === g.key);
              return ps.length ? (
                <Enter key={g.title} i={gi} style={{ marginBottom: 14 }}>
                  <T k="micro" style={{ marginBottom: 8, marginLeft: 4 }}>{g.title}</T>
                  <Glass kind="profile" variant="frost" radius={26}>
                    {ps.map((p, i) => (
                      <PlayerLine key={p.id} i={i} p={p} first={!i} onPress={() => openPlayer(p.id)} sub={[p.number ? `#${p.number}` : null, p.nation, p.age ? `${p.age} yrs` : null].filter(Boolean).join(' · ')} right={
                        <View style={{ alignItems: 'flex-end' }}>
                          <T k="headline" style={{ fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold', color: p.value ? colors.ink : colors.inkFaint }}>{p.value ? money(p.value) : '-'}</T>
                          {g.key !== 'G' && p.apps ? <T k="caption" style={{ fontSize: 11, color: colors.inkFaint }}>{p.goals}G {p.assists}A</T> : null}
                        </View>
                      } />
                    ))}
                  </Glass>
                </Enter>
              ) : null;
            }) : <Empty text="ESPN does not publish a squad for this team." />)}
            {tab === 'injuries' && (hurt.length ? (
              <Enter>
                <Glass kind="profile" variant="frost" radius={26}>
                  {hurt.map((p, i) => (
                    <PlayerLine key={p.id} p={p} first={!i} onPress={() => openPlayer(p.id)} sub={[p.injury!.status, p.injury!.detail].filter(Boolean).join(' · ')} right={
                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <HeartPulse size={16} color={colors.live} />
                        <T k="caption" style={{ fontSize: 11 }}>{p.injury!.return ? `Back ${short(p.injury!.return)}` : p.injury!.reported ? `Reported ${short(p.injury!.reported)}` : 'No return date'}</T>
                      </View>
                    } />
                  ))}
                </Glass>
              </Enter>
            ) : <Empty text="No injuries reported for this squad." />)}
          </Slide>
        </>
      )}
    </Page>
  );
}
