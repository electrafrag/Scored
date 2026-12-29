import React from 'react';
import { ScrollView } from 'react-native-gesture-handler';
import { View } from 'react-native';
import { SPORTS, type Sport } from '@/data/types';
import { colors, line } from '@/theme/tokens';
import { Beat, Pop } from './Motion';
import { Press } from './Press';
import { T } from './Text';
import { SPORT_LOOK } from './sports';

/** Sport picker: a tile per sport in its own colour. */
export function SportTiles({ value, onChange }: { value: Sport; onChange: (s: Sport) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginTop: 10, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
      {SPORTS.map((s, i) => {
        const on = s.id === value;
        const { Icon, tint } = SPORT_LOOK[s.id];
        return (
          <Pop key={s.id} i={i} from={0.8}>
            <Press onPress={() => onChange(s.id)} scale={0.92} accessibilityState={{ selected: on }}>
              <Beat on={on} size={1.07}>
                <View style={{ minWidth: 76, alignItems: 'center', gap: 5, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 18, backgroundColor: on ? `${tint}3D` : line(0.06), borderWidth: 1, borderColor: on ? tint : line(0.1) }}>
                  <Icon size={20} color={on ? tint : colors.inkDim} />
                  <T k="caption" style={{ fontSize: 11, color: on ? colors.ink : colors.inkDim }}>{s.label}</T>
                </View>
              </Beat>
            </Press>
          </Pop>
        );
      })}
    </ScrollView>
  );
}
