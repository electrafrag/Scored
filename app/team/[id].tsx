import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, MapPin } from 'lucide-react-native';
import { coach, squad, team, teamFixtures } from '@/data/apisports';
import { toggleTeam, useStore } from '@/state/store';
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

type Tab = 'fixtures' | 'results' | 'squad' | 'info';
const GROUPS = ['Goalkeeper', 'Defender', 'Midfielder', 'Attacker'];

export default function TeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tid = Number(id);
  const r = useRouter();
  const [tab, setTab] = useState<Tab>('fixtures');
  const favTeams = useStore((s) => s.favTeams);
  const info = useAsync(() => team(tid), [tid]);
  const fx = useAsync(() => teamFixtures(tid), [tid]);
  const sq = useAsync(() => (tab === 'squad' ? squad(tid) : Promise.resolve(null)), [tid, tab === 'squad']);
  const co = useAsync(() => (tab === 'info' ? coach(tid) : Promise.resolve(null)), [tid, tab === 'info']);
  const t = info.data?.data;
  const following = favTeams.some((x) => String(x.id) === String(tid));

  return (
    <Screen back title={t?.team.name ?? 'Team'} subtitle={t?.country}>
      {info.error ? <ErrorCard message={info.error} onRetry={info.reload} /> : (
        <>
          <Glass variant="liquid" radius={30} contentStyle={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Img uri={t?.team.logo} size={72} label={t?.team.name} />
            <View style={{ flex: 1, gap: 4 }}>
              {t?.venue.name ? <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><MapPin size={14} color={colors.inkDim} /><T k="caption" numberOfLines={1} style={{ flex: 1 }}>{t.venue.name}{t.venue.city ? `, ${t.venue.city}` : ''}</T></View> : null}
              {t?.founded ? <T k="caption">Founded {t.founded}</T> : null}
              {t?.venue.capacity ? <T k="caption">Capacity {t.venue.capacity.toLocaleString()}</T> : null}
            </View>
            {t && (
              <Press onPress={() => toggleTeam({ id: tid, name: t.team.name, logo: t.team.logo, source: 'api' })}>
                <Glass variant="flat" radius={999} tint={following ? 'rgba(139,92,246,0.6)' : undefined} contentStyle={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Heart size={14} color="#fff" fill={following ? '#fff' : 'transparent'} />
                  <T k="caption" style={{ color: '#fff' }}>{following ? 'Following' : 'Follow'}</T>
                </Glass>
              </Press>
            )}
          </Glass>
          <View style={{ marginTop: 18 }}>
            <Chips<Tab> items={[{ id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, { id: 'squad', label: 'Squad' }, { id: 'info', label: 'Info' }]} value={tab} onChange={setTab} />
          </View>
          <View style={{ marginTop: 18 }}>
            {(tab === 'fixtures' || tab === 'results') && (fx.loading && !fx.data ? <SkeletonList rows={5} h={58} /> : fx.error ? <ErrorCard message={fx.error} onRetry={fx.reload} /> : (() => {
              const all = fx.data?.data ?? [];
              const list = tab === 'results' ? all.filter((f) => f.homeGoals != null).reverse().slice(0, 30) : all.filter((f) => f.homeGoals == null).slice(0, 30);
              return list.length ? <Glass variant="frost" radius={26}>{list.map((f, i) => <FixtureRow key={f.id} f={f} last={i === list.length - 1} />)}</Glass> : <Empty text="Nothing to show for this season." />;
            })())}
            {tab === 'squad' && (sq.loading && !sq.data ? <SkeletonList rows={6} h={54} /> : sq.error ? <ErrorCard message={sq.error} onRetry={sq.reload} /> : GROUPS.map((g) => {
              const ps = (sq.data?.data ?? []).filter((p) => p.position === g);
              return ps.length ? (
                <Section key={g} title={`${g}s`}>
                  <Glass variant="frost" radius={26}>
                    {ps.map((p, i) => (
                      <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: { id: String(p.id) } })} scale={0.99}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                          <Img uri={p.photo} size={38} round label={p.name} fit="cover" />
                          <View style={{ flex: 1 }}><T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T><T k="caption">{p.age ? `${p.age} yrs` : ''}</T></View>
                          <T k="caption">{p.number ?? ''}</T>
                        </View>
                      </Press>
                    ))}
                  </Glass>
                </Section>
              ) : null;
            }))}
            {tab === 'info' && (
              <Glass variant="frost" radius={26} contentStyle={{ padding: 18, gap: 10 }}>
                {co.data?.data ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Img uri={co.data.data.photo} size={44} round label={co.data.data.name} fit="cover" />
                    <View><T k="micro">Head coach</T><T k="headline">{co.data.data.name}</T><T k="caption">{co.data.data.nationality}</T></View>
                  </View>
                ) : <T k="body">{co.loading ? 'Loading coach...' : 'Coach information is not available.'}</T>}
                {t?.venue.image ? <Img uri={t.venue.image} size={300} fit="cover" style={{ width: '100%', height: 170, borderRadius: 18 }} /> : null}
              </Glass>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}
