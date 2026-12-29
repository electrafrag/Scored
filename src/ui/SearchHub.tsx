import React, { useEffect, useState } from 'react';
import { Group, SettingsRow } from './SettingsRow';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { Bike, CircleDot, Clock, Disc3, Flag, Shuffle, Target, Trophy, X } from 'lucide-react-native';
import { readJson, writeJson } from '@/data/storage';
import type { Sport } from '@/data/types';
import { patch } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Img, PlayerImg } from './Img';
import { Pop } from './Motion';
import { Press } from './Press';
import { Section } from './Screen';
import { T } from './Text';

// ---- what was opened lately --------------------------------------------------
export type Recent = { key: string; name: string; image?: string | null; player?: boolean; path: string; params: Record<string, string> };
const KEY = 'search:recent';
let cache: Recent[] | null = null;
const listeners = new Set<(r: Recent[]) => void>();
const save = (next: Recent[]) => {
  cache = next;
  listeners.forEach((f) => f(next));
  void writeJson(KEY, next);
};
export const remember = (r: Recent) => save([r, ...(cache ?? []).filter((x) => x.key !== r.key)].slice(0, 12));

export function Recents() {
  const r = useRouter();
  const theme = useTheme();
  const [list, setList] = useState<Recent[]>(cache ?? []);
  useEffect(() => {
    listeners.add(setList);
    if (!cache) void readJson<Recent[]>(KEY).then((v) => { cache ??= v ?? []; setList(cache); });
    return () => { listeners.delete(setList); };
  }, []);
  if (!list.length) return null;
  return (
    <Section title="Recent" right={<Press onPress={() => save([])} hitSlop={10}><T k="caption" style={{ color: theme.accentSoft }}>Clear</T></Press>}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {list.map((x) => (
          <Press key={x.key} onPress={() => r.push({ pathname: x.path, params: x.params } as never)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, paddingLeft: 8, paddingRight: 10, borderRadius: 999, backgroundColor: line(0.08) }}>
              {x.image === undefined ? <Clock size={18} color={colors.inkDim} /> : x.player ? <PlayerImg name={x.name} direct={x.image} size={24} /> : <Img uri={x.image} size={24} label={x.name} />}
              <T k="headline" numberOfLines={1} style={{ fontSize: 13, maxWidth: 140 }}>{x.name}</T>
              <Press onPress={() => save(list.filter((y) => y.key !== x.key))} hitSlop={8} accessibilityLabel={`Remove ${x.name}`}><X size={13} color={colors.inkFaint} /></Press>
            </View>
          </Press>
        ))}
      </ScrollView>
    </Section>
  );
}

// ---- every sport, one tap ----------------------------------------------------
const SPORTS: { label: string; about: string; Icon: typeof Flag; sport?: Sport; path?: string }[] = [
  { label: 'Football', about: 'Live scores', Icon: CircleDot, sport: 'football' },
  { label: 'NBA', about: 'Tables and games', Icon: Disc3, path: '/nba' },
  { label: 'EuroLeague', about: 'Tables and games', Icon: Trophy, path: '/euroleague' },
  { label: 'Formula 1', about: 'Races and standings', Icon: Flag, sport: 'f1' },
  { label: 'MotoGP', about: 'Races and standings', Icon: Bike, sport: 'motogp' },
  { label: 'Tennis', about: 'Rankings and matches', Icon: Target, sport: 'tennis' },
];

export function SportGrid() {
  const r = useRouter();
  return (
    <Section title="Sports">
      <Group>
        {SPORTS.map((s) => (
          <SettingsRow key={s.label} Icon={s.Icon} label={s.label} detail={s.about} onPress={() => { if (s.path) return r.push(s.path as never); patch({ sport: s.sport! }); r.navigate('/scores' as never); }} />
        ))}
      </Group>
    </Section>
  );
}

// ---- the greats -------------------------------------------------------------
const LEGENDS = ['Pelé', 'Diego Maradona', 'Johan Cruyff', 'Zinedine Zidane', 'Ronaldinho', 'Ronaldo (Brazilian footballer)', 'Michael Jordan', 'Kobe Bryant', 'Ayrton Senna', 'Michael Schumacher', 'Valentino Rossi', 'Roger Federer', 'Serena Williams', 'Nikos Galis'];
const shortName = (t: string) => t.replace(/ \(.*\)$/, '');

export function Legends() {
  const r = useRouter();
  const theme = useTheme();
  const open = (title: string) => r.push({ pathname: '/legend', params: { title } } as never);
  return (
    <Section title="Legends" right={
      <Press onPress={() => open(LEGENDS[Math.floor(Math.random() * LEGENDS.length)])} hitSlop={10}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Shuffle size={14} color={theme.accentSoft} /><T k="caption" style={{ color: theme.accentSoft }}>Random</T></View>
      </Press>
    }>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
        {LEGENDS.map((t) => (
          <Press key={t} onPress={() => open(t)}>
            <View style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: line(0.08), borderWidth: 1, borderColor: line(0.12) }}>
              <T k="headline" style={{ fontSize: 13 }}>{shortName(t)}</T>
            </View>
          </Press>
        ))}
      </ScrollView>
    </Section>
  );
}

/** Competition slugs start with the country or the governing body. */
export const COUNTRIES: { id: string; label: string; test: RegExp }[] = [
  { id: 'all', label: 'All', test: /./ }, { id: 'eng', label: 'England', test: /^eng\./ }, { id: 'esp', label: 'Spain', test: /^esp\./ },
  { id: 'ita', label: 'Italy', test: /^ita\./ }, { id: 'ger', label: 'Germany', test: /^ger\./ }, { id: 'fra', label: 'France', test: /^fra\./ },
  { id: 'gre', label: 'Greece', test: /^gre\./ }, { id: 'uefa', label: 'Europe', test: /^uefa\./ }, { id: 'fifa', label: 'World', test: /^fifa\./ },
];
