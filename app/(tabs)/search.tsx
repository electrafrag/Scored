import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Search as SearchIcon } from 'lucide-react-native';
import { LEAGUES, espnSearch, featuredPlayers, leagueLogo, popularTeams } from '@/data/espnStats';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors, font } from '@/theme/tokens';

function Tile({ uri, label, round, onPress }: { uri?: string | null; label: string; round?: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} style={{ width: 82, alignItems: 'center', gap: 8 }}>
      <Glass variant="frost" radius={round ? 36 : 26} contentStyle={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
        <Img uri={uri} size={round ? 72 : 44} round={round} label={label} fit={round ? 'cover' : 'contain'} />
      </Glass>
      <T k="caption" numberOfLines={1} style={{ textAlign: 'center', fontSize: 11 }}>{label}</T>
    </Press>
  );
}

const H = { marginHorizontal: -18, paddingHorizontal: 18 } as const;

export default function SearchTab() {
  const r = useRouter();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 400);
    return () => clearTimeout(t);
  }, [text]);

  const res = useAsync(() => (term.length >= 2 ? espnSearch(term) : Promise.resolve(null)), [term]);
  const teams = useAsync(popularTeams, []);
  const players = useAsync(featuredPlayers, []);
  const openTeam = (id: string, league: string) => r.push({ pathname: '/team/[id]', params: { id, league } });
  const openPlayer = (id: string) => r.push({ pathname: '/player/[id]', params: { id } });

  return (
    <Screen title="Search" tabs>
      <Glass variant="liquid" radius={26} contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 52 }}>
        <SearchIcon size={19} color={colors.inkDim} />
        <TextInput value={text} onChangeText={setText} placeholder="Teams and players" placeholderTextColor={colors.inkFaint} autoCorrect={false} style={{ flex: 1, color: colors.ink, fontFamily: font.medium, fontSize: 15 }} selectionColor={colors.violetSoft} />
      </Glass>

      {term.length >= 2 ? (
        <View style={{ marginTop: 18 }}>
          {res.loading && !res.data ? <SkeletonList rows={5} h={54} /> : res.error && !res.data ? <ErrorCard message={res.error} onRetry={res.reload} /> : res.data && res.data.length ? (
            <Enter><Glass variant="frost" radius={26}>
              {res.data.map((h, i) => (
                <Press key={h.kind + h.id} onPress={() => (h.kind === 'team' ? openTeam(h.id, h.league || 'eng.1') : openPlayer(h.id))} scale={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <Img uri={h.logo} size={38} round={h.kind === 'player'} label={h.name} fit={h.kind === 'player' ? 'cover' : 'contain'} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{h.name}</T>
                      <T k="caption" numberOfLines={1}>{h.kind === 'team' ? 'Team' : 'Player'}{h.sub ? ` · ${h.sub}` : ''}</T>
                    </View>
                  </View>
                </Press>
              ))}
            </Glass></Enter>
          ) : <Empty text={`No results for "${term}".`} />}
        </View>
      ) : (
        <>
          <Section title="Top leagues">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={H}>
              {LEAGUES.map((l) => <Tile key={l.slug} uri={leagueLogo(l.slug)} label={l.name} onPress={() => r.push({ pathname: '/league/[id]', params: { id: l.slug } })} />)}
            </ScrollView>
          </Section>
          <Section title="Popular teams">
            {teams.loading ? <SkeletonList rows={1} h={96} /> : teams.error ? <ErrorCard message={teams.error} onRetry={teams.reload} /> : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={H}>
                {teams.data!.map((t) => <Tile key={t.id} uri={t.logo} label={t.name} onPress={() => openTeam(t.id, t.league)} />)}
              </ScrollView>
            )}
          </Section>
          <Section title="Popular players">
            {players.loading ? <SkeletonList rows={1} h={96} /> : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={H}>
                {(players.data ?? []).map((p) => <Tile key={p.id} round uri={p.logo} label={p.name} onPress={() => openPlayer(p.id)} />)}
              </ScrollView>
            )}
          </Section>
        </>
      )}
    </Screen>
  );
}
