import React, { memo, useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { Search as SearchIcon, Star } from 'lucide-react-native';
import { type Hit, LEAGUES, espnSearch, featuredPlayers, leagueLogo, popularTeams } from '@/data/espnStats';
import { findPeople } from '@/data/wiki';
import { type LeagueInfo, TOP_FOOTBALL, leagueDirectory } from '@/data/leagues';
import { toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { useStaged } from '@/state/useStaged';
import { Screen, Section } from '@/ui/Screen';
import { Enter } from '@/ui/Enter';
import { Chips } from '@/ui/Chips';
import { COUNTRIES, Legends, Recents, remember, SportGrid } from '@/ui/SearchHub';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const H = { marginHorizontal: -18, paddingHorizontal: 18 } as const;

function Tile({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Press onPress={onPress} style={{ width: 82, alignItems: 'center', gap: 8 }}>
      {children}
      <T k="caption" numberOfLines={2} style={{ textAlign: 'center', fontSize: 11, lineHeight: 14 }}>{label}</T>
    </Press>
  );
}

function Badge({ uri, label }: { uri?: string | null; label: string }) {
  return (
    <Glass variant="flat" radius={26} contentStyle={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
      <Img uri={uri} size={46} label={label} />
    </Glass>
  );
}

function Strip<V>({ data, id, render }: { data: V[]; id: (v: V) => string; render: (v: V) => React.ReactElement }) {
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={id}
      renderItem={({ item }) => render(item)}
      showsHorizontalScrollIndicator={false}
      initialNumToRender={5}
      maxToRenderPerBatch={4}
      windowSize={3}
      contentContainerStyle={{ gap: 12, paddingRight: 18 }}
      style={H}
    />
  );
}

function Competitions({ items, followed, onOpen }: { items: LeagueInfo[]; followed: string[]; onOpen: (slug: string) => void }) {
  const theme = useTheme();
  return (
    <Glass plain variant="frost" radius={26}>
      {items.map((l, i) => {
        const on = followed.includes(l.slug);
        return (
          <Press key={l.slug} onPress={() => onOpen(l.slug)} scale={0.99}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
              <Img uri={l.logo} size={28} label={l.name} />
              <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{l.name}</T>
              <Press onPress={() => toggleLeague(l.slug)} hitSlop={12} accessibilityLabel={on ? `Unfollow ${l.name}` : `Follow ${l.name}`}>
                <Star size={18} color={on ? theme.accentSoft : colors.inkFaint} fill={on ? theme.accentSoft : 'transparent'} />
              </Press>
            </View>
          </Press>
        );
      })}
    </Glass>
  );
}

/** Followed first, then the big ones. */
function useCompetitions() {
  const followed = useStore((s) => s.favLeagues);
  const dir = useAsync(leagueDirectory, [], { keep: 'leagues' });
  const list = useMemo(() => {
    const rank = (l: LeagueInfo) => (followed.includes(l.slug) ? 0 : TOP_FOOTBALL.includes(l.slug) ? 1 : 2);
    const pos = (l: LeagueInfo) => (TOP_FOOTBALL.indexOf(l.slug) + 1 || 999);
    return [...(dir.data ?? [])].sort((a, b) => rank(a) - rank(b) || pos(a) - pos(b) || a.name.localeCompare(b.name));
  }, [dir.data, followed]);
  return { dir, followed, list };
}

const Browse = memo(function Browse({ hidden }: { hidden: boolean }) {
  const r = useRouter();
  const theme = useTheme();
  const sport = useStore((s) => (s.sport === 'basketball' ? 'basketball' : 'football'));
  const { dir, followed, list: competitions } = useCompetitions();
  const teams = useAsync(popularTeams, [], { keep: 'popular-teams' });
  const players = useAsync(() => featuredPlayers(sport), [sport]);
  const [count, setCount] = useState(6);
  const stage = useStaged(4); // one section at a time, so opening the tab never stalls
  const [country, setCountry] = useState('all');
  const inCountry = useMemo(() => competitions.filter((l) => COUNTRIES.find((c) => c.id === country)!.test.test(l.slug)), [competitions, country]);
  const openTeam = (id: string, league: string) => r.push({ pathname: '/team/[id]', params: { id, league } });
  const openPlayer = (h: Hit) => r.push({ pathname: '/player/[id]', params: h.sport === 'basketball' ? { id: h.id, sport: h.sport, league: h.league ?? 'nba' } : { id: h.id } });
  const openLeague = (slug: string) => r.push({ pathname: '/league/[id]', params: { id: slug } });
  return (
    <View style={hidden ? { display: 'none' } : undefined}>
          <Recents />
          <SportGrid />
          <Section title="Top leagues">
            <Strip data={LEAGUES} id={(l) => l.slug} render={(l) => (
                <Tile label={l.name} onPress={() => openLeague(l.slug)}>
                  <Badge uri={leagueLogo(l.slug)} label={l.name} />
                </Tile>
              )} />
          </Section>
          {stage < 1 ? null : <Section title="Popular teams">
            {!teams.data ? (teams.error && !teams.loading ? <ErrorCard message={teams.error} onRetry={teams.reload} /> : <SkeletonList rows={1} h={96} />) : (
              <Strip data={teams.data} id={(t) => t.id} render={(t) => (
                <Tile label={t.name} onPress={() => openTeam(t.id, t.league)}>
                    <Badge uri={t.logo} label={t.name} />
                  </Tile>
              )} />
            )}
          </Section>}
          {stage < 2 ? null : <Section title={sport === 'basketball' ? 'NBA players' : 'Popular players'}>
            {!players.data ? <SkeletonList rows={1} h={96} /> : (
              <Strip data={players.data} id={(p) => p.id} render={(p) => (
                <Tile label={p.name} onPress={() => openPlayer(p)}>
                    <PlayerImg name={p.name} direct={p.logo} sport={p.sport} size={72} style={{ borderWidth: 1, borderColor: line(0.25) }} />
                  </Tile>
              )} />
            )}
          </Section>}
          {stage < 3 ? null : <Legends />}
          {stage < 4 ? null : <Section title={competitions.length ? `All competitions (${competitions.length})` : 'All competitions'}>
            {!competitions.length ? (dir.error && !dir.loading ? <ErrorCard message={dir.error} onRetry={dir.reload} /> : <SkeletonList rows={4} h={52} />) : (
              <>
                <View style={{ marginBottom: 12 }}><Chips<string> items={COUNTRIES} value={country} onChange={(c) => { setCountry(c); setCount(c === 'all' ? 6 : 20); }} /></View>
                {inCountry.length ? <Competitions items={inCountry.slice(0, count)} followed={followed} onOpen={openLeague} /> : <Empty text="No competitions listed here." />}
                {count < inCountry.length ? (
                  <Press onPress={() => setCount((c) => c + 20)} style={{ marginTop: 10 }}>
                    <Glass variant="flat" radius={20} contentStyle={{ paddingVertical: 13, alignItems: 'center' }}>
                      <T k="caption" style={{ color: theme.accentSoft }}>Show more</T>
                    </Glass>
                  </Press>
                ) : null}
              </>
            )}
          </Section>}
    </View>
  );
});

type Kind = 'all' | 'teams' | 'players' | 'competitions' | 'legends';
const KINDS: { id: Kind; label: string }[] = [{ id: 'all', label: 'Everything' }, { id: 'teams', label: 'Teams' }, { id: 'players', label: 'Players' }, { id: 'competitions', label: 'Competitions' }, { id: 'legends', label: 'Legends' }];

function SearchBox({ onTerm }: { onTerm: (t: string) => void }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  useEffect(() => {
    const t = setTimeout(() => onTerm(text.trim()), 450);
    return () => clearTimeout(t);
  }, [text, onTerm]);
  return (
    <Glass variant="liquid" radius={26} contentStyle={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 52 }}>
      <SearchIcon size={19} color={colors.inkDim} />
      <TextInput value={text} onChangeText={setText} placeholder="Teams, players, competitions" placeholderTextColor={colors.inkFaint} autoCorrect={false} style={{ flex: 1, color: colors.ink, fontFamily: font.medium, fontSize: 15 }} selectionColor={theme.accentSoft} />
    </Glass>
  );
}

export default function SearchTab() {
  const r = useRouter();
  const [term, setTerm] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const { followed, list: competitions } = useCompetitions();
  const res = useAsync(async () => ({ term, hits: term.length >= 2 ? await espnSearch(term) : [] }), [term]);
  const past = useAsync(async () => ({ term, people: term.length >= 3 ? await findPeople(term) : [] }), [term]);
  const people = past.data?.term === term ? past.data.people : [];

  const matching = term.length >= 2 && (kind === 'all' || kind === 'competitions') ? competitions.filter((l) => fold(l.name).includes(fold(term))).slice(0, 8) : [];
  const found = res.data?.term === term ? res.data.hits : null;
  const hits = found?.filter((h) => kind === 'all' || (kind === 'teams' && h.kind === 'team') || (kind === 'players' && h.kind !== 'team')) ?? null;
  const legends = kind === 'all' || kind === 'legends' ? people : [];

  const openTeam = (id: string, league: string) => r.push({ pathname: '/team/[id]', params: { id, league } });
  const openPlayer = (h: Hit) => r.push({ pathname: '/player/[id]', params: h.sport === 'basketball' ? { id: h.id, sport: h.sport, league: h.league ?? 'nba' } : { id: h.id } });
  const openLeague = (slug: string) => r.push({ pathname: '/league/[id]', params: { id: slug } });

  return (
    <Screen title="Search" tabs>
      <SearchBox onTerm={setTerm} />

      {term.length >= 2 ? (
        <View style={{ marginTop: 18, gap: 14 }}>
          <Chips<Kind> items={KINDS} value={kind} onChange={setKind} />
          {matching.length ? <Competitions items={matching} followed={followed} onOpen={(slug) => { const l = matching.find((x) => x.slug === slug)!; remember({ key: `l${slug}`, name: l.name, image: l.logo, path: '/league/[id]', params: { id: slug } }); openLeague(slug); }} /> : null}
          {!hits ? (res.error && !res.loading ? <ErrorCard message={res.error} onRetry={res.reload} /> : <SkeletonList rows={5} h={54} />) : hits.length ? (
            <Enter>
              <Glass variant="frost" radius={26}>
                {hits.map((h, i) => (
                  <Press key={h.kind + h.id} scale={0.99} onPress={() => {
                    const team = h.kind === 'team';
                    remember({ key: h.kind + h.id, name: h.name, image: h.logo ?? null, player: !team, path: team ? '/team/[id]' : '/player/[id]', params: team ? { id: h.id, league: h.league || 'all' } : h.sport === 'basketball' ? { id: h.id, sport: 'basketball', league: h.league ?? 'nba' } : { id: h.id } });
                    if (team) openTeam(h.id, h.league || 'all');
                    else openPlayer(h);
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
                      {h.kind === 'team' ? <Img uri={h.logo} size={40} label={h.name} /> : <PlayerImg name={h.name} direct={h.logo} sport={h.sport} size={40} />}
                      <View style={{ flex: 1 }}>
                        <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{h.name}</T>
                        <T k="caption" numberOfLines={1}>{h.kind === 'team' ? 'Team' : h.sport === 'basketball' ? 'Basketball player' : 'Player'}{h.sub ? ` · ${h.sub}` : ''}</T>
                      </View>
                    </View>
                  </Press>
                ))}
              </Glass>
            </Enter>
          ) : !matching.length && !legends.length ? <Empty text={`No results for "${term}".`} /> : null}
          {legends.length ? (
            <Section title="Careers and trophies, retired too">
              <Glass variant="frost" radius={26}>
                {legends.map((p, i) => (
                  <Press key={p.title} onPress={() => { remember({ key: `w${p.title}`, name: p.title, image: p.photo ?? null, path: '/legend', params: { title: p.title } }); r.push({ pathname: '/legend', params: { title: p.title } } as never); }} scale={0.99}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
                      <Img uri={p.photo} size={40} label={p.title} />
                      <View style={{ flex: 1 }}>
                        <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.title}</T>
                        <T k="caption" numberOfLines={1}>{p.about}</T>
                      </View>
                    </View>
                  </Press>
                ))}
              </Glass>
            </Section>
          ) : null}
        </View>
      ) : null}
      <Browse hidden={term.length >= 2} />
    </Screen>
  );
}
