import React from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import { findPeople, legend } from '@/data/wiki';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';

/** History and trophies for anyone, retired or not. Opened by Wikipedia title, or by name. */
export default function LegendScreen() {
  const { title, name } = useLocalSearchParams<{ title?: string; name?: string }>();
  const theme = useTheme();
  const q = useAsync(async () => {
    const page = title ?? (await findPeople(name ?? ''))[0]?.title;
    if (!page) throw new Error('No career page found for this name.');
    return legend(page);
  }, [title, name]);
  const d = q.data;
  return (
    <Screen back title={d?.title ?? name ?? title ?? 'Career'} subtitle={d?.about}>
      {!d ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={120} />) : (
        <>
          <Glass variant="liquid" radius={30} contentStyle={{ padding: 18, gap: 12, alignItems: 'center' }}>
            {d.photo ? <Img uri={d.photo} size={120} fit="cover" style={{ borderRadius: 60 }} /> : null}
            <T k="body" style={{ fontSize: 13, color: colors.ink }}>{d.summary}</T>
          </Glass>
          {d.facts.length ? (
            <Section title="Career">
              <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
                {d.facts.map(([k, v], i) => (
                  <View key={k} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <T k="caption" style={{ width: 120 }}>{k}</T>
                    <T k="headline" style={{ flex: 1, fontSize: 13, textAlign: 'right' }}>{v}</T>
                  </View>
                ))}
              </Glass>
            </Section>
          ) : null}
          {d.clubs.length ? (
            <Section title="Clubs, year by year">
              <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
                {d.clubs.map((c, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <T k="caption" style={{ width: 82 }}>{c.years}</T>
                    <T k="headline" style={{ flex: 1, fontSize: 13 }}>{c.team}</T>
                    {c.apps ? <T k="caption">{c.apps}{c.goals ? ` (${c.goals.replace(/[()]/g, '')})` : ''}</T> : null}
                  </View>
                ))}
              </Glass>
              {d.clubs.some((c) => c.apps) ? <T k="caption" style={{ marginTop: 8, paddingHorizontal: 4 }}>Appearances, with goals or points in brackets.</T> : null}
            </Section>
          ) : null}
          {d.honours.map((h, hi) => (
            <Section key={h.heading + hi} title={h.heading}>
              <Glass variant="frost" radius={26} contentStyle={{ padding: 14, gap: 10 }}>
                {h.items.map((it, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                    <Trophy size={14} color={theme.accentSoft} style={{ marginTop: 3 }} />
                    <T k="body" style={{ flex: 1, fontSize: 13, color: colors.ink }}>{it}</T>
                  </View>
                ))}
              </Glass>
            </Section>
          ))}
          {!d.honours.length && !d.facts.length && !d.clubs.length ? <Section title="Trophies"><Empty text="The article has no trophy list the app can read." /></Section> : null}
          <Press onPress={() => Linking.openURL(d.url)} style={{ alignSelf: 'center', padding: 14 }}>
            <T k="caption" style={{ color: theme.accentSoft }}>Text from Wikipedia (CC BY-SA). Read the full article</T>
          </Press>
        </>
      )}
    </Screen>
  );
}
