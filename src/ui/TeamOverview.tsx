import React from 'react';
import { View } from 'react-native';
import { type Fixture, leagueName, leagueTable, type SquadMember, type TeamPage } from '@/data/espnStats';
import { money, type PlayerFacts, squadFacts, valuesDate } from '@/data/lineupInfo';
import { useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors } from '@/theme/tokens';
import { Enter } from './Enter';
import { CountUp, Pop } from './Motion';
import { Glass } from './Glass';
import { Img, PlayerImg } from './Img';
import { Press } from './Press';
import { T } from './Text';

const RESULT = { W: '#1F9D55', D: '#8A8794', L: '#D0453F' };
const outcome = (f: Fixture, id: string): keyof typeof RESULT | null => {
  const [us, them] = f.home.id === id ? [f.home, f.away] : [f.away, f.home];
  if (us.score == null || them.score == null) return null;
  return us.score > them.score ? 'W' : us.score < them.score ? 'L' : 'D';
};
const mine = { color: '#fff' };
const avg = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0);

function Card({ title, note, i, children }: { title: string; note?: string; i: number; children: React.ReactNode }) {
  return (
    <Enter i={i} style={{ marginBottom: 14 }}>
      <T k="micro" style={{ marginBottom: 8, marginLeft: 4 }}>{title}</T>
      <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 12 }}>
        {children}
        {note ? <T k="caption" style={{ fontSize: 10, color: colors.inkFaint }}>{note}</T> : null}
      </Glass>
    </Enter>
  );
}

function Cells({ items }: { items: [string, string | number][] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
      {items.map(([label, value]) => (
        <View key={label} style={{ width: '25%', alignItems: 'center', gap: 2 }}>
          <CountUp value={value} style={{ fontSize: 18, lineHeight: 24 }} />
          <T k="caption" numberOfLines={1} style={{ fontSize: 10 }}>{label}</T>
        </View>
      ))}
    </View>
  );
}

function PlayerRow({ p, right, onPress }: { p: SquadMember; right: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} scale={0.98}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <PlayerImg name={p.name} direct={p.photo} age={p.age} size={38} />
        <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{p.name}</T>
        <T k="headline" style={{ fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold' }}>{right}</T>
      </View>
    </Press>
  );
}

export function TeamOverview({ t, onMatch, onPlayer }: { t: TeamPage; onMatch: (f: Fixture) => void; onPlayer: (id: string) => void }) {
  const theme = useTheme();
  const layout = useStore((s) => s.layouts.team);
  const table = useAsync(() => (t.league && t.league !== 'all' ? leagueTable(t.league) : Promise.resolve(null)), [t.league]);
  const facts = useAsync(() => (t.league && t.league !== 'all' ? squadFacts(t.league, t.id) : Promise.resolve({} as Record<string, PlayerFacts>)), [t.league, t.id]);

  const played = t.fixtures.filter((f) => f.done && outcome(f, t.id));
  const form = played.slice(-6);
  const next = t.fixtures.find((f) => !f.done && (f.live || f.date > Date.now() - 4 * 3600_000));
  const record = (games: Fixture[]) => (['W', 'D', 'L'] as const).map((k) => games.filter((f) => outcome(f, t.id) === k).length).join('-');
  const goals = played.map((f) => (f.home.id === t.id ? [f.home.score!, f.away.score!] : [f.away.score!, f.home.score!]));

  const rows = table.data?.groups.find((g) => g.rows.some((r) => r.id === t.id))?.rows ?? [];
  const at = rows.findIndex((r) => r.id === t.id);
  const row = rows[at];
  const near = at < 0 ? [] : rows.slice(Math.max(0, Math.min(at - 2, rows.length - 5)), Math.max(0, Math.min(at - 2, rows.length - 5)) + 5);

  const info = t.squad.map((p) => ({ p, f: facts.data?.[p.id] ?? {} }));
  const ages = t.squad.map((p) => p.age).filter((n): n is number => !!n);
  const heights = info.map((x) => x.f.height).filter((n): n is number => !!n);
  const valued = info.filter((x) => x.f.value != null).sort((a, b) => b.f.value! - a.f.value!);
  const nations = new Set(t.squad.map((p) => p.nation).filter(Boolean));
  const top = (key: 'goals' | 'assists') => t.squad.filter((p) => p[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, 3);

  const match = (label: string, f: Fixture) => (
    <Press onPress={() => onMatch(f)} scale={0.98}>
      <View style={{ gap: 10 }}>
        <T k="caption" numberOfLines={1} style={{ textAlign: 'center' }}>{[label, f.league].filter(Boolean).join(' · ')}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {[f.home, null, f.away].map((s, i) => (s ? (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Img uri={s.logo} size={44} label={s.name} />
              <T k="headline" numberOfLines={1} style={{ fontSize: 13 }}>{s.name}</T>
            </View>
          ) : (
            <View key={i} style={{ width: 92, alignItems: 'center' }}>
              <T k="title" style={{ fontSize: 22 }}>{f.done || f.live ? `${f.home.score ?? ''} - ${f.away.score ?? ''}` : new Date(f.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
              <T k="caption" style={{ fontSize: 11, color: f.live ? colors.live : colors.inkDim }}>{f.live ? 'LIVE' : f.done ? 'Full time' : new Date(f.date).toLocaleDateString([], { day: 'numeric', month: 'short' })}</T>
            </View>
          )))}
        </View>
      </View>
    </Press>
  );

  const blocks: Record<string, React.ReactNode> = {
    next: next ? <Card title="Next match" i={0}>{match(next.live ? 'Now' : 'Up next', next)}</Card> : null,
    form: played.length ? (
        <Card title="Form" i={1} note={`From the ${played.length} results ESPN publishes for this team, all competitions.`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {form.map((f, fi) => {
              const o = outcome(f, t.id)!;
              const opp = f.home.id === t.id ? f.away : f.home;
              return (
                <Pop key={f.id} i={fi + 2} from={0.4}>
                <Press onPress={() => onMatch(f)} scale={0.9}>
                  <View style={{ alignItems: 'center', gap: 6 }}>
                    <Img uri={opp.logo} size={26} label={opp.name} />
                    <View style={{ minWidth: 40, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8, backgroundColor: RESULT[o], alignItems: 'center' }}>
                      <T k="headline" style={{ fontSize: 11, color: '#fff' }}>{f.home.id === t.id ? `${f.home.score}-${f.away.score}` : `${f.away.score}-${f.home.score}`}</T>
                    </View>
                  </View>
                </Press>
                </Pop>
              );
            })}
          </View>
          <Cells items={[['W-D-L', record(played)], ['Home', record(played.filter((f) => f.home.id === t.id))], ['Away', record(played.filter((f) => f.away.id === t.id))], ['Clean sheets', goals.filter((g) => g[1] === 0).length]]} />
          <Cells items={[['Scored', goals.reduce((n, g) => n + g[0], 0)], ['Conceded', goals.reduce((n, g) => n + g[1], 0)], ['GF / game', avg(goals.map((g) => g[0])).toFixed(1)], ['GA / game', avg(goals.map((g) => g[1])).toFixed(1)]]} />
        </Card>
      ) : null,
    table: row ? (
        <Card title={leagueName(t.league)} i={2}>
          <Cells items={[['Position', row.rank], ['Points', row.pts], ['Played', row.p], ['Goal diff', row.gd > 0 ? `+${row.gd}` : row.gd]]} />
          <View>
            {near.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 12, backgroundColor: r.id === t.id ? theme.accentFill : 'transparent' }}>
                <T k="caption" style={[{ width: 20 }, r.id === t.id && mine]}>{r.rank}</T>
                <Img uri={r.logo} size={18} label={r.name} />
                <T k="headline" numberOfLines={1} style={[{ flex: 1, fontSize: 13 }, r.id === t.id && mine]}>{r.short}</T>
                <T k="caption" style={[{ width: 28, textAlign: 'right' }, r.id === t.id && mine]}>{r.p}</T>
                <T k="headline" style={[{ width: 30, textAlign: 'right', fontSize: 13 }, r.id === t.id && mine]}>{r.pts}</T>
              </View>
            ))}
          </View>
        </Card>
      ) : null,
    squad: t.squad.length ? (
        <Card title="Squad" i={3} note={valued.length ? `Value covers ${valued.length} of ${t.squad.length} players, from an open copy of Transfermarkt data${valuesDate ? ` (${valuesDate})` : ''}.` : undefined}>
          <Cells items={[['Players', t.squad.length], ['Avg age', ages.length ? avg(ages).toFixed(1) : '-'], ['Avg height', heights.length ? `${Math.round(avg(heights) * 2.54)} cm` : '-'], ['Nations', nations.size || '-']]} />
          {valued.length ? <Cells items={[['Known value', money(valued.reduce((n, x) => n + x.f.value!, 0))], ['Average', money(avg(valued.map((x) => x.f.value!)))]]} /> : null}
        </Card>
      ) : null,
    valuable: valued.length ? (
        <Card title="Most valuable" i={4}>
          {valued.slice(0, 3).map((x) => <PlayerRow key={x.p.id} p={x.p} right={money(x.f.value!)} onPress={() => onPlayer(x.p.id)} />)}
        </Card>
      ) : null,
    leaders: (['goals', 'assists'] as const).map((k) => (top(k).length ? (
        <Card key={k} title={k === 'goals' ? 'Top scorers' : 'Top assists'} i={5}>
          {top(k).map((p) => <PlayerRow key={p.id} p={p} right={String(p[k])} onPress={() => onPlayer(p.id)} />)}
        </Card>
      ) : null)),
  };
  return (
    <>
      {layout.filter((b) => !b.hidden).map((b) => <React.Fragment key={b.id}>{blocks[b.id]}</React.Fragment>)}
    </>
  );
}
