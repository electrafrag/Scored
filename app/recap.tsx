import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { summary } from '@/data/predict';
import type { Streak } from '@/data/predict';
import { readJson } from '@/data/storage';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { ShareCard } from '@/ui/ShareCard';
import { T } from '@/ui/Text';

type Scorium = { best: number; streak: Streak | null; top: { answer: string; points: number } | null };

function Numbers({ items }: { items: [string, string | number][] }) {
  return (
    <Glass variant="frost" radius={26} contentStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
      {items.map(([l, v]) => (
        <View key={l} style={{ width: '33.33%', alignItems: 'center' }}>
          <T k="num" style={{ fontSize: 26 }}>{v}</T>
          <T k="caption" style={{ textAlign: 'center' }}>{l}</T>
        </View>
      ))}
    </Glass>
  );
}

export default function Recap() {
  const theme = useTheme();
  const s = useStore((x) => x);
  const [game, setGame] = useState<Scorium>({ best: 0, streak: null, top: null });
  const [card, setCard] = useState(false);
  useEffect(() => {
    void Promise.all([readJson<number>('scorium:best'), readJson<number>('scorium:best:football'), readJson<Streak>('scorium:streak'), readJson<Scorium['top']>('scorium:top')])
      .then(([a, b, streak, top]) => setGame({ best: Math.max(a ?? 0, b ?? 0), streak, top }));
  }, []);
  const p = summary(Object.values(s.predictions));
  const right = Object.values(s.predictions).filter((x) => x.result && x.result !== 'void' && Math.sign(x.result.h - x.result.a) === Math.sign(x.h - x.a)).length;
  const accuracy = p.marked ? `${Math.round((right / p.marked) * 100)}%` : '-';
  return (
    <Screen back title="Your season" subtitle="Everything counted on this phone">
      <Section title="Predictions">
        <Numbers items={[['Points', p.total], ['Exact scores', p.exact], ['Right result', accuracy], ['Marked', p.marked], ['Current streak', p.streak]]} />
      </Section>
      <Section title="Scorium">
        <Numbers items={[['Best score', game.best], ['Daily streak', game.streak?.n ?? 0], ['Best streak', game.streak?.best ?? 0]]} />
        {game.top ? <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>Rarest answer: {game.top.answer}, {game.top.points} points</T> : null}
      </Section>
      <Section title="Following">
        <Numbers items={[['Teams', s.favTeams.length], ['Players', s.favPlayers.length], ['Leagues', s.favLeagues.length]]} />
      </Section>
      <Press onPress={() => setCard(true)} style={{ marginTop: 18 }}>
        <View style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center', backgroundColor: theme.accentFill }}>
          <T k="headline" style={{ color: '#fff' }}>Share my season</T>
        </View>
      </Press>
      {card ? <ShareCard data={{ top: s.name ? `${s.name}'s season` : 'My season', big: String(p.total), lines: ['prediction points', `${p.exact} exact scores, ${accuracy} right`, `Scorium best ${game.best}`, `Daily streak ${game.streak?.best ?? 0}`] }} onClose={() => setCard(false)} /> : null}
    </Screen>
  );
}
