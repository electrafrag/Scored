import React from 'react';
import { Linking, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import type { Legend } from '@/data/wiki';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Enter } from './Enter';
import { Glass } from './Glass';
import { Press } from './Press';
import { Section } from './Screen';
import { Empty } from './Skeleton';
import { T } from './Text';

/** Trophies, career facts and year-by-year clubs from a Wikipedia article. */
export function CareerView({ d }: { d: Legend }) {
  const theme = useTheme();
  return (
    <>
      {d.honours.map((h, hi) => (
        <Enter key={h.heading + hi} i={Math.min(hi, 4)}>
          <Section title={h.heading} right={<T k="caption">{h.items.length}</T>}>
            <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 10, gap: 6 }}>
              {h.items.map((it, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, backgroundColor: line(0.05) }}>
                  <View style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accentFill }}>
                    <Trophy size={15} color="#fff" />
                  </View>
                  <T k="body" style={{ flex: 1, fontSize: 13, color: colors.ink }}>{it}</T>
                </View>
              ))}
            </Glass>
          </Section>
        </Enter>
      ))}
      {d.facts.length ? (
        <Section title="Career facts">
          <Glass kind="profile" variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
            {d.facts.map(([k, v], i) => (
              <View key={k} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                <T k="caption" style={{ width: 120 }}>{k}</T>
                <T k="headline" style={{ flex: 1, fontSize: 13, textAlign: 'right' }}>{v}</T>
              </View>
            ))}
          </Glass>
        </Section>
      ) : null}
      {d.clubs.length ? (
        <Section title="Clubs, year by year">
          <Glass kind="profile" variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
            {d.clubs.map((c, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                <T k="caption" style={{ width: 82 }}>{c.years}</T>
                <T k="headline" style={{ flex: 1, fontSize: 13 }}>{c.team}</T>
                {c.apps ? <T k="caption">{c.apps}{c.goals ? ` (${c.goals.replace(/[()]/g, '')})` : ''}</T> : null}
              </View>
            ))}
          </Glass>
          {d.clubs.some((c) => c.apps) ? <T k="caption" style={{ marginTop: 8, paddingHorizontal: 4 }}>Appearances, with goals or points in brackets.</T> : null}
        </Section>
      ) : null}
      {!d.honours.length && !d.facts.length && !d.clubs.length ? <Section title="Trophies"><Empty text="The article has no trophy list the app can read." /></Section> : null}
      <Press onPress={() => Linking.openURL(d.url)} style={{ alignSelf: 'center', padding: 14 }}>
        <T k="caption" style={{ color: theme.accentSoft }}>Text from Wikipedia (CC BY-SA). Read the full article</T>
      </Press>
    </>
  );
}
