import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { type NewsItem } from '@/data/types';
import { useSports } from '@/state/useSports';
import { newsFor, savedNews } from '@/data/espn';
import { patch, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Refresh, ScreenHead, useScreenPadding } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img, thumb } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { line } from '@/theme/tokens';
import { useCover } from '@/ui/cover';
import { usePageLook } from '@/ui/pageLook';
import { StaleNote } from '@/ui/StaleNote';

const ago = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

const PAGE = 10;
const THUMB = 84;

const Article = memo(function Article({ n, onFail }: { n: NewsItem; onFail: () => void }) {
  const [broken, setBroken] = useState(false);
  return (
    <Press onPress={() => Linking.openURL(n.url).catch(onFail)} style={{ marginBottom: 12 }}>
      <Glass plain kind="news" variant="frost" radius={24} contentStyle={{ flexDirection: 'row', gap: 14, padding: 14 }}>
        {n.image && !broken ? <Img uri={thumb(n.image, THUMB)} fallback={n.image} size={THUMB} fit="cover" style={{ borderRadius: 16 }} onFail={(u) => u === n.image && setBroken(true)} /> : null}
        <View style={{ flex: 1, gap: 6 }}>
          <T k="headline" numberOfLines={3}>{n.title}</T>
          {n.summary ? <T k="body" numberOfLines={2} style={{ fontSize: 12, lineHeight: 17 }}>{n.summary}</T> : null}
          <T k="caption">{[n.category, n.source, ago(n.published)].filter(Boolean).join(' · ')}</T>
        </View>
      </Glass>
    </Press>
  );
});

/** The newest story, with its picture across the page. */
const Lead = memo(function Lead({ n, onFail }: { n: NewsItem; onFail: () => void }) {
  const [broken, setBroken] = useState(false);
  const w = useWindowDimensions().width - 36;
  if (broken) return <Article n={n} onFail={onFail} />;
  return (
    <Press onPress={() => Linking.openURL(n.url).catch(onFail)} scale={0.985} style={{ marginBottom: 20 }}>
      <Image source={{ uri: n.image! }} style={{ width: w, height: Math.round(w * 0.56), borderRadius: 18, backgroundColor: line(0.08) }} contentFit="cover" transition={180} recyclingKey={n.url} onError={() => setBroken(true)} />
      <T k="title" numberOfLines={3} style={{ marginTop: 12, fontSize: 21, lineHeight: 26 }}>{n.title}</T>
      {n.summary ? <T k="body" numberOfLines={2} style={{ marginTop: 4 }}>{n.summary}</T> : null}
      <T k="caption" style={{ marginTop: 6 }}>{[n.category, ago(n.published)].filter(Boolean).join(', ')}</T>
    </Press>
  );
});

export default function News() {
  const picked = useStore((s) => s.sport);
  const sport = picked === 'motogp' ? 'f1' : picked; // ESPN has no MotoGP news
  const pad = useScreenPadding(true);
  const look = usePageLook('rest', undefined, 300, { top: -pad.paddingTop, left: -pad.paddingHorizontal });
  useCover(!!look.background);
  const sports = useSports();
  const [pulling, setPulling] = useState(false);
  const q = useAsync(() => newsFor(sport), [sport], { fresh: true, saved: () => savedNews(sport), keep: `news:${sport}` });

  const [category, setCategory] = useState('All');
  const [count, setCount] = useState(PAGE);
  const [note, setNote] = useState('');
  const list = useRef<FlatList<NewsItem>>(null);
  const openFailed = useCallback(() => setNote('That article could not be opened.'), []);
  // a different sport or category starts again from the top
  useEffect(() => {
    setCount(PAGE);
    setNote('');
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [sport, category]);
  // coming back to the tab brings in anything newer; within five minutes this costs no request
  const { reload } = q;
  useFocusEffect(useCallback(() => reload(), [reload]));
  const categories = useMemo(() => [...new Set((q.data ?? []).map((n) => n.category).filter((c): c is string => !!c))], [q.data]);
  // a category from another sport must not leave the list empty
  const active = categories.includes(category) ? category : 'All';
  const shown = useMemo(() => (active === 'All' ? q.data ?? [] : (q.data ?? []).filter((n) => n.category === active)), [q.data, active]);

  // the pictures for the next page are fetched before it is scrolled to
  useEffect(() => {
    const next = shown.slice(count, count + PAGE).flatMap((n) => (n.image ? [thumb(n.image, THUMB)] : []));
    if (next.length) void Image.prefetch(next, 'memory-disk');
  }, [shown, count]);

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
      style={{ flex: 1, backgroundColor: look.background }}
      contentContainerStyle={pad}
      data={shown.slice(0, count)}
      ref={list}
      onEndReachedThreshold={0.6}
      onEndReached={() => setCount((c) => (c < shown.length ? c + PAGE : c))}
      keyExtractor={(n) => n.url}
      renderItem={({ item, index }) => (index === 0 && item.image ? <Lead n={item} onFail={openFailed} /> : <Article n={item} onFail={openFailed} />)}
      showsVerticalScrollIndicator={false}
      initialNumToRender={4}
      maxToRenderPerBatch={3}
      updateCellsBatchingPeriod={60}
      windowSize={5}
      removeClippedSubviews
      refreshControl={<Refresh refreshing={pulling} onRefresh={refresh} />}
      ListHeaderComponent={
        <View style={{ marginBottom: 20 }}>
          {look.behind}
          <ScreenHead title="News" />
          {note ? <T k="caption" style={{ marginBottom: 10 }}>{note}</T> : null}
          {q.data ? <StaleNote error={q.error} /> : null}
          <Chips items={sports.filter((s) => s.id !== 'motogp')} value={sport} onChange={(s) => patch({ sport: s })} />
          {categories.length > 1 ? <View style={{ marginTop: 10 }}><Chips items={['All', ...categories].map((c) => ({ id: c, label: c }))} value={active} onChange={setCategory} /></View> : null}
        </View>
      }
      ListEmptyComponent={
        q.data ? <Empty text="No headlines right now." /> : q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={5} h={110} />
      }
    />
  );
}
