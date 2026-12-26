import React, { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Hit, PlayerPage, TeamPage, espnSearch, playerPage, teamPage } from '@/data/espnStats';
import { tr } from '@/i18n';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Screen } from '@/ui/Screen';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';

type Kind = 'player' | 'team';
type Line = { label: string; a: number | null; b: number | null };

function Picker({ kind, sport, picked, onPick }: { kind: Kind; sport?: Hit['sport']; picked: Hit | null; onPick: (h: Hit | null) => void }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 350);
    return () => clearTimeout(t);
  }, [text]);
  const q = useAsync(async () => ({ query, list: query.length > 1 ? await espnSearch(query) : [] }), [query]);
  const list = q.data?.query === query ? q.data.list.filter((h) => h.kind === kind && (!sport || h.sport === sport)).slice(0, 6) : [];
  if (picked) {
    return (
      <Press onPress={() => { onPick(null); setText(''); setQuery(''); }} style={{ flex: 1 }} accessibilityLabel={`Change ${picked.name}`}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          {kind === 'player' ? <PlayerImg name={picked.name} direct={picked.logo} sport={picked.sport} size={72} /> : <Img uri={picked.logo} size={72} label={picked.name} />}
          <T k="headline" numberOfLines={2} style={{ textAlign: 'center', fontSize: 14 }}>{picked.name}</T>
          <T k="caption">Change</T>
        </View>
      </Press>
    );
  }
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <TextInput value={text} onChangeText={setText} placeholder={tr('Search')} placeholderTextColor={colors.inkFaint} autoCorrect={false} style={{ color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: line(0.08) }} />
      {list.map((h) => (
        <Press key={h.sport + h.id} onPress={() => onPick(h)}>
          <View style={{ paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10, backgroundColor: line(0.05) }}>
            <T k="headline" numberOfLines={1} style={{ fontSize: 13 }}>{h.name}</T>
            <T k="caption" numberOfLines={1} style={{ fontSize: 10.5 }}>{h.sub}</T>
          </View>
        </Press>
      ))}
      {q.error && !q.loading ? <T k="caption">Search failed. Try again.</T> : null}
    </View>
  );
}

function Bars({ lines }: { lines: Line[] }) {
  const theme = useTheme();
  return (
    <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 14 }}>
      {lines.map((l) => {
        const max = Math.max(l.a ?? 0, l.b ?? 0) || 1;
        const side = (v: number | null, end: boolean, color: string) => (
          <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: line(0.07), flexDirection: 'row', justifyContent: end ? 'flex-end' : 'flex-start' }}>
            <View style={{ width: `${(Math.max(0, v ?? 0) / max) * 100}%`, borderRadius: 4, backgroundColor: color }} />
          </View>
        );
        return (
          <View key={l.label} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T k="headline" style={{ width: 54 }}>{l.a ?? '-'}</T>
              <T k="caption" numberOfLines={2} style={{ flex: 1, textAlign: 'center' }}>{l.label}</T>
              <T k="headline" style={{ width: 54, textAlign: 'right' }}>{l.b ?? '-'}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>{side(l.a, true, theme.accent)}{side(l.b, false, theme.second)}</View>
          </View>
        );
      })}
    </Glass>
  );
}

function playerLines(a: PlayerPage, b: PlayerPage): Line[] {
  const map = (p: PlayerPage) => new Map((p.splits[0]?.stats ?? []).filter((s) => Number.isFinite(s.value)).map((s) => [s.name, s]));
  const x = map(a);
  const y = map(b);
  const names = [...new Set([...x.keys(), ...y.keys()])];
  return [{ label: 'Age', a: a.age ?? null, b: b.age ?? null }, ...names.map((n) => ({ label: (x.get(n) ?? y.get(n))!.display, a: x.get(n)?.value ?? null, b: y.get(n)?.value ?? null }))];
}

/** The last ten finished matches plus the squad. */
function teamNumbers(t: TeamPage) {
  const last = t.fixtures.filter((f) => f.done && f.home.score != null && f.away.score != null).slice(-10);
  const mine = last.map((f) => (f.home.id === t.id ? [f.home.score!, f.away.score!] : [f.away.score!, f.home.score!]));
  const ages = t.squad.map((m) => m.age).filter((v): v is number => !!v);
  const has = mine.length > 0;
  return {
    Matches: has ? mine.length : null,
    Wins: has ? mine.filter(([f, g]) => f > g).length : null,
    Draws: has ? mine.filter(([f, g]) => f === g).length : null,
    Losses: has ? mine.filter(([f, g]) => f < g).length : null,
    'Goals scored': has ? mine.reduce((n, [f]) => n + f, 0) : null,
    'Goals conceded': has ? mine.reduce((n, [, g]) => n + g, 0) : null,
    'Squad size': t.squad.length || null,
    'Average age': ages.length ? Number((ages.reduce((n, v) => n + v, 0) / ages.length).toFixed(1)) : null,
  };
}

export default function Compare() {
  const [kind, setKind] = useState<Kind>('player');
  const [a, setA] = useState<Hit | null>(null);
  const [b, setB] = useState<Hit | null>(null);
  const key = a && b ? `${kind}:${a.id}:${b.id}` : '';
  const q = useAsync(async (): Promise<{ key: string; lines: Line[]; note: string }> => {
    if (!a || !b) return { key: '', lines: [], note: '' };
    if (kind === 'player') {
      const [x, y] = await Promise.all([a, b].map((h) => playerPage(h.id, h.sport, h.league)));
      return { key, lines: playerLines(x, y), note: `${x.name}: ${x.splits[0]?.label ?? 'no season stats'}\n${y.name}: ${y.splits[0]?.label ?? 'no season stats'}` };
    }
    const [x, y] = await Promise.all([a, b].map((h) => teamPage(h.league ?? 'all', h.id)));
    const n = teamNumbers(x);
    const m = teamNumbers(y);
    return { key, lines: (Object.keys(n) as (keyof typeof n)[]).map((l) => ({ label: l, a: n[l], b: m[l] })), note: 'Results cover up to the last 10 finished matches in all competitions.' };
  }, [key]);
  return (
    <Screen back title={tr('Compare')}>
      <Chips<Kind> items={[{ id: 'player', label: 'Players' }, { id: 'team', label: 'Teams' }]} value={kind} onChange={(k) => { setKind(k); setA(null); setB(null); }} />
      <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 14, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Picker key={`a${kind}`} kind={kind} sport={b?.sport} picked={a} onPick={setA} />
        <Picker key={`b${kind}`} kind={kind} sport={a?.sport} picked={b} onPick={setB} />
      </Glass>
      {key ? (
        <View style={{ marginTop: 14, gap: 10 }}>
          {q.data?.key === key ? (
            <>
              <Bars lines={q.data.lines} />
              <T k="caption" style={{ paddingHorizontal: 4 }}>{q.data.note}</T>
            </>
          ) : q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={48} />}
        </View>
      ) : <T k="caption" style={{ marginTop: 14, textAlign: 'center' }}>Pick two to compare.</T>}
    </Screen>
  );
}
