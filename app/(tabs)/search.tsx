import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Search as SearchIcon, Trophy } from 'lucide-react-native';
import { FAMOUS_LEAGUES, leagueLogo, popular, search } from '@/data/apisports';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors, font } from '@/theme/tokens';

function Row({ children, onPress, last }: { children: React.ReactNode; onPress: () => void; last?: boolean }) {
  return (
    <Press onPress={onPress} scale={0.985}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 0.5, borderColor: 'rgba(255,255,255,0.08)' }}>{children}</View>
    </Press>
  );
}

function Tile({ uri, label, round, onPress }: { uri?: string | null; label: string; round?: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} style={{ width: 82, alignItems: 'center', gap: 8 }}>
      <Glass variant="flat" radius={round ? 36 : 26} contentStyle={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
        <Img uri={uri} size={round ? 72 : 44} round={round} label={label} fit={round ? 'cover' : 'contain'} />
      </Glass>
      <T k="caption" numberOfLines={1} style={{ textAlign: 'center', fontSize: 11 }}>{label}</T>
    </Press>
  );
}

export default function SearchTab() {
  const r = useRouter();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 450);
    return () => clearTimeout(t);
  }, [text]);

  const res = useAsync(() => (term.length >= 3 ? search(term) : Promise.resolve(null)), [term]);
  const pop = useAsync(popular, []);

  return (
    <Screen title="Search" tabs>
      <Glass variant="liquid" radius={26} contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 52 }}>
        <SearchIcon size={19} color={colors.inkDim} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Teams, players, leagues"
          placeholderTextColor={colors.inkFaint}
          autoCorrect={false}
          style={{ flex: 1, color: colors.ink, fontFamily: font.medium, fontSize: 15 }}
          selectionColor={colors.violetSoft}
        />
      </Glass>

      {term.length >= 3 ? (
        <View style={{ marginTop: 8 }}>
          {res.loading && !res.data ? <View style={{ marginTop: 18 }}><SkeletonList rows={4} h={54} /></View> : res.error ? <View style={{ marginTop: 18 }}><ErrorCard message={res.error} onRetry={res.reload} /></View> : res.data && (
            <>
              {res.data.data.leagues.length > 0 && (
                <Section title="Leagues">
                  <Glass variant="frost" radius={24}>
                    {res.data.data.leagues.slice(0, 5).map((l, i, a) => (
                      <Row key={l.id} last={i === a.length - 1} onPress={() => r.push({ pathname: '/league/[id]', params: { id: String(l.id) } })}>
                        <Img uri={l.logo} size={30} label={l.name} />
                        <View style={{ flex: 1 }}><T k="headline" numberOfLines={1}>{l.name}</T><T k="caption">{l.country}</T></View>
                      </Row>
                    ))}
                  </Glass>
                </Section>
              )}
              {res.data.data.teams.length > 0 && (
                <Section title="Teams">
                  <Glass variant="frost" radius={24}>
                    {res.data.data.teams.slice(0, 8).map((t, i, a) => (
                      <Row key={String(t.team.id)} last={i === a.length - 1} onPress={() => r.push({ pathname: '/team/[id]', params: { id: String(t.team.id) } })}>
                        <Img uri={t.team.logo} size={30} label={t.team.name} />
                        <View style={{ flex: 1 }}><T k="headline" numberOfLines={1}>{t.team.name}</T><T k="caption">{t.country}</T></View>
                      </Row>
                    ))}
                  </Glass>
                </Section>
              )}
              {res.data.data.players.length > 0 && (
                <Section title="Players">
                  <Glass variant="frost" radius={24}>
                    {res.data.data.players.slice(0, 10).map((p, i, a) => (
                      <Row key={p.id} last={i === a.length - 1} onPress={() => r.push({ pathname: '/player/[id]', params: { id: String(p.id) } })}>
                        <Img uri={p.photo} size={36} round label={p.name} fit="cover" />
                        <View style={{ flex: 1 }}><T k="headline" numberOfLines={1}>{p.name}</T><T k="caption">{[p.nationality, p.age ? `${p.age} yrs` : null].filter(Boolean).join(' · ')}</T></View>
                      </Row>
                    ))}
                  </Glass>
                </Section>
              )}
              {!res.data.data.leagues.length && !res.data.data.teams.length && !res.data.data.players.length && <Empty text={`No results for "${term}".`} />}
            </>
          )}
        </View>
      ) : (
        <>
          <Section title="Top leagues">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
              {FAMOUS_LEAGUES.map((l) => <Tile key={l.id} uri={leagueLogo(l.id)} label={l.name} onPress={() => r.push({ pathname: '/league/[id]', params: { id: String(l.id) } })} />)}
            </ScrollView>
          </Section>
          <Section title="Popular teams">
            {pop.loading ? <SkeletonList rows={1} h={96} /> : pop.error ? <ErrorCard message={pop.error} onRetry={pop.reload} /> : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
                {pop.data!.data.teams.map((t) => <Tile key={String(t.id)} uri={t.logo} label={t.name} onPress={() => r.push({ pathname: '/team/[id]', params: { id: String(t.id) } })} />)}
              </ScrollView>
            )}
          </Section>
          {pop.data && (
            <Section title="Popular players">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
                {pop.data.data.players.map((p) => <Tile key={p.id} round uri={p.photo} label={p.name} onPress={() => r.push({ pathname: '/player/[id]', params: { id: String(p.id) } })} />)}
              </ScrollView>
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
