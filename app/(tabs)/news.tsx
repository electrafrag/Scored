import React, { memo, useState } from 'react';
import { FlatList, Linking, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { type NewsItem, SPORTS } from '@/data/types';
import { newsFor, savedNews } from '@/data/espn';
import { patch, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Refresh, ScreenHead, useScreenPadding } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img, crop } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { useTheme } from '@/theme/theme';

const ago = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

const open = (n: NewsItem) => Linking.openURL(n.url).catch(() => {});

function Meta({ n }: { n: NewsItem }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      {n.category ? <T k="micro" style={{ color: theme.accentSoft }}>{n.category}</T> : null}
      <T k="caption" numberOfLines={1}>{n.source} · {ago(n.published)}</T>
    </View>
  );
}

/** The newest story, with a wide picture and its summary. */
function Lead({ n }: { n: NewsItem }) {
  const width = useWindowDimensions().width - 36;
  const height = Math.round((width * 9) / 16);
  const [failed, setFailed] = useState<string | null>(null);
  const small = n.image ? crop(n.image, width, height) : null;
  return (
    <Press onPress={() => open(n)} style={{ marginBottom: 18 }} accessibilityRole="link">
      <Glass kind="news" variant="frost" radius={26}>
        {n.image && small ? (
          <Image source={{ uri: failed === small ? n.image : small }} onError={() => setFailed(small)} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" transition={220} recyclingKey={n.image} />
        ) : null}
        <View style={{ padding: 16, gap: 8 }}>
          <Meta n={n} />
          <T k="title" numberOfLines={3} style={{ fontSize: 21, lineHeight: 26 }}>{n.title}</T>
          {n.summary ? <T k="body" numberOfLines={2}>{n.summary}</T> : null}
        </View>
      </Glass>
    </Press>
  );
}

const Article = memo(function Article({ n }: { n: NewsItem }) {
  return (
    <Press onPress={() => open(n)} style={{ marginBottom: 10 }} accessibilityRole="link">
      <Glass kind="news" variant="frost" radius={20} contentStyle={{ flexDirection: 'row', gap: 14, padding: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 8 }}>
          <T k="headline" numberOfLines={3} style={{ fontSize: 15, lineHeight: 20 }}>{n.title}</T>
          <Meta n={n} />
        </View>
        {n.image ? <Img uri={crop(n.image, 88, 88)} fallback={n.image} size={88} fit="cover" style={{ borderRadius: 14 }} /> : null}
      </Glass>
    </Press>
  );
});

const PAGE = 15;

export default function News() {
  const picked = useStore((s) => s.sport);
  const sport = picked === 'motogp' ? 'f1' : picked; // ESPN has no MotoGP news
  const pad = useScreenPadding(true);
  const [pulling, setPulling] = useState(false);
  // Filter and page belong to one sport, so switching sport starts again from the top.
  const [view, setView] = useState({ sport, category: 'All', shown: PAGE });
  const { category, shown } = view.sport === sport ? view : { category: 'All', shown: PAGE };
  const q = useAsync(() => newsFor(sport), [sport], { fresh: true, saved: () => savedNews(sport) });
  const all = q.data ?? [];
  const categories = ['All', ...new Set(all.flatMap((n) => (n.category ? [n.category] : [])))];
  const list = category === 'All' ? all : all.filter((n) => n.category === category);
  const [lead, ...rest] = list;

  const refresh = () => {
    setPulling(true);
    newsFor(sport, true)
      .catch(() => {})
      .finally(() => {
        setPulling(false);
        q.reload();
      });
  };

  // A FlatList only builds the cards near the screen, which keeps opening this tab cheap.
  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pad}
      data={rest.slice(0, shown)}
      keyExtractor={(n) => n.url}
      renderItem={({ item }) => <Article n={item} />}
      showsVerticalScrollIndicator={false}
      initialNumToRender={5}
      maxToRenderPerBatch={4}
      windowSize={7}
      onEndReachedThreshold={0.6}
      onEndReached={() => shown < rest.length && setView({ sport, category, shown: shown + PAGE })}
      refreshControl={<Refresh refreshing={pulling} onRefresh={refresh} />}
      ListHeaderComponent={
        <View>
          <ScreenHead title="News" />
          <Chips items={SPORTS.filter((s) => s.id !== 'motogp')} value={sport} onChange={(s) => patch({ sport: s })} />
          {categories.length > 2 ? (
            <View style={{ marginTop: 10 }}>
              <Chips<string> items={categories.map((c) => ({ id: c, label: c }))} value={category} onChange={(c) => setView({ sport, category: c, shown: PAGE })} />
            </View>
          ) : null}
          <View style={{ height: 18 }} />
          {lead ? <Lead key={lead.url} n={lead} /> : null}
        </View>
      }
      ListEmptyComponent={
        lead ? undefined : q.data ? <Empty text="No headlines right now." /> : q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={110} />
      }
    />
  );
}
