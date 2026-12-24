import React from 'react';
import { Linking, View } from 'react-native';
import { SPORTS } from '@/data/types';
import { newsFor } from '@/data/espn';
import { patch, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';

const ago = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

export default function News() {
  const picked = useStore((s) => s.sport);
  const sport = picked === 'motogp' ? 'f1' : picked; // ESPN has no MotoGP news
  const q = useAsync(() => newsFor(sport), [sport]);
  return (
    <Screen title="News" tabs onRefresh={q.reload} refreshing={false}>
      <Chips items={SPORTS.filter((s) => s.id !== 'motogp')} value={sport} onChange={(s) => patch({ sport: s })} />
      <View style={{ marginTop: 20, gap: 12 }}>
        {q.loading && !q.data ? <SkeletonList rows={5} h={110} /> : q.error && !q.data ? <ErrorCard message={q.error} onRetry={q.reload} /> : !q.data?.length ? <Empty text="No headlines right now." /> : q.data.map((n) => (
          <Press key={n.url} onPress={() => Linking.openURL(n.url)}>
            <Glass variant="frost" radius={24} contentStyle={{ flexDirection: 'row', gap: 14, padding: 14 }}>
              {n.image ? <Img uri={n.image} size={84} fit="cover" style={{ borderRadius: 16 }} /> : null}
              <View style={{ flex: 1, gap: 6 }}>
                <T k="headline" numberOfLines={3}>{n.title}</T>
                <T k="caption">{n.source} · {ago(n.published)}</T>
              </View>
            </Glass>
          </Press>
        ))}
      </View>
    </Screen>
  );
}
