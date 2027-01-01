import React, { useEffect, useRef, useState } from 'react';
import { Linking, View, useWindowDimensions } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { FACTS, TRIVIA } from '@/data/facts';
import type { Match, NewsItem } from '@/data/types';
import { useMotion } from '@/state/useMotion';
import { useToday } from '@/state/useToday';
import { useTheme } from '@/theme/theme';
import { line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

type Card = { key: string; kind: string; title: string; text: string; hidden?: string; onPress?: () => void };

/** Picks `n` entries, moving on each day so the strip is not the same every time. */
const daily = <V,>(list: V[], n: number, day: number) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(day * n + i) % list.length]);

/** A swipeable strip of upcoming games, headlines, trivia and facts. It turns by itself until touched. */
export function Discover({ next, news, focused }: { next: Match[]; news: NewsItem[]; focused: boolean }) {
  'use no memo'; // reads the clock while rendering
  useToday();
  const r = useRouter();
  const theme = useTheme();
  const { reduced } = useMotion();
  const { width } = useWindowDimensions();
  const w = width - 36;
  const [page, setPage] = useState(0);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const list = useRef<FlatList<Card>>(null);

  const day = Math.floor(Date.now() / 86_400_000);
  const trivia = daily(TRIVIA, 3, day).map((t): Card => ({ key: t.q, kind: 'Trivia', title: t.q, text: 'Tap to see the answer', hidden: t.a }));
  const facts = daily(FACTS, 3, day).map((f): Card => ({ key: f.title, kind: 'Did you know', title: f.title, text: f.text }));
  const games = next.slice(0, 2).map((m): Card => ({
    key: m.id,
    kind: 'Coming up',
    title: `${m.home.short ?? m.home.name} v ${m.away.short ?? m.away.name}`,
    text: `${m.league}, ${new Date(m.kickoff).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    onPress: () => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } }),
  }));
  const headlines = news.slice(0, 2).map((n): Card => ({ key: n.url, kind: 'News', title: n.title, text: 'Tap to read', onPress: () => Linking.openURL(n.url) }));
  // one of each in turn, so the same kind is not bunched together
  const groups = [games, trivia, headlines, facts];
  const cards = [0, 1, 2].flatMap((i) => groups.flatMap((g) => (g[i] ? [g[i]] : [])));
  const count = cards.length;

  useEffect(() => {
    if (touched || reduced || !focused || count < 2) return;
    const t = setTimeout(() => {
      const to = (page + 1) % count;
      list.current?.scrollToOffset({ offset: to * (w + 12), animated: true });
      setPage(to);
    }, 6000);
    return () => clearTimeout(t);
  }, [page, touched, reduced, focused, count, w]);

  return (
    <View style={{ gap: 10 }}>
      <FlatList
        ref={list}
        horizontal
        data={cards}
        keyExtractor={(c) => c.key}
        showsHorizontalScrollIndicator={false}
        snapToInterval={w + 12}
        decelerationRate="fast"
        initialNumToRender={2}
        windowSize={3}
        style={{ marginHorizontal: -18 }}
        contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}
        onScrollBeginDrag={() => setTouched(true)}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / (w + 12)))}
        renderItem={({ item: c }) => {
          const answered = c.hidden && open[c.key];
          return (
            <Press onPress={() => { setTouched(true); if (c.hidden) setOpen((o) => ({ ...o, [c.key]: !o[c.key] })); else c.onPress?.(); }} style={{ width: w }}>
              <Glass variant="frost" radius={24} contentStyle={{ padding: 18, gap: 8, height: 138, justifyContent: 'space-between' }}>
                <T k="caption" style={{ color: theme.accentSoft }}>{c.kind}</T>
                <T k="headline" numberOfLines={3}>{c.title}</T>
                <T k={answered ? 'headline' : 'caption'} numberOfLines={2}>{answered ? c.hidden : c.text}</T>
              </Glass>
            </Press>
          );
        }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5 }}>
        {cards.map((c, i) => <View key={c.key} style={{ width: i === page ? 16 : 5, height: 5, borderRadius: 3, backgroundColor: i === page ? theme.accent : line(0.2) }} />)}
      </View>
    </View>
  );
}
