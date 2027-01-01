import React from 'react';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { Press } from './Press';
import { T } from './Text';
import { colors, line } from '@/theme/tokens';

/** Horizontal selector. The active one is filled with the text colour. */
export function Chips<V extends string | number>({ items, value, onChange }: { items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 18 }} style={{ flexGrow: 0 }}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Press key={String(it.id)} onPress={() => onChange(it.id)}>
            <View style={{ paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? colors.ink : line(0.09) }}>
              <T k="caption" style={{ fontSize: 13, color: on ? colors.base : colors.inkDim }}>{it.label}</T>
            </View>
          </Press>
        );
      })}
    </ScrollView>
  );
}
