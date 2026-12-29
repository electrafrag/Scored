import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { findTitle, legend, headline } from '@/data/wiki';
import { useAsync } from '@/state/useAsync';
import { CareerView } from '@/ui/CareerView';
import { Slide, Tabs } from '@/ui/Tabs';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { ProfileHero } from '@/ui/ProfileHero';
import { Screen } from '@/ui/Screen';
import { MatchBackdrop, matchBase } from '@/ui/MatchBackdrop';
import { useTheme } from '@/theme/theme';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';
import { colors } from '@/theme/tokens';
import { View } from 'react-native';

/** Drivers, riders, tennis players and anyone retired. Opened by Wikipedia title, or by name. */
export default function LegendScreen() {
  const { title, name } = useLocalSearchParams<{ title?: string; name?: string }>();
  const [tab, setTab] = useState<'career' | 'story'>('career');
  const q = useAsync(async () => {
    const page = title ?? (await findTitle(name ?? ''));
    if (!page) throw new Error('No career page found for this name.');
    return legend(page);
  }, [title, name]);
  const d = q.data;
  const theme = useTheme();
  return (
    <Screen back background={matchBase()} behind={<MatchBackdrop height={340} home={theme.colors[0]} away={theme.colors[1]} />}>
      {!d ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={120} />) : (
        <>
          <Enter>
            <ProfileHero photo={<Img uri={d.photo} label={d.title} size={92} round fit="cover" top />} name={d.title} sub={d.about} tiles={headline(d.facts)} />
          </Enter>
          <View style={{ marginTop: 16 }}>
            <Tabs<'career' | 'story'> items={[{ id: 'career', label: 'Trophies and career' }, { id: 'story', label: 'Biography' }]} value={tab} onChange={setTab} />
          </View>
          <Slide at={tab} order={['career', 'story']}>
          {tab === 'career' ? <CareerView d={d} /> : (
            <Enter style={{ marginTop: 14 }}>
              <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 18 }}>
                <T k="body" style={{ color: colors.ink }}>{d.summary || 'No summary published.'}</T>
              </Glass>
            </Enter>
          )}
          </Slide>
        </>
      )}
    </Screen>
  );
}
