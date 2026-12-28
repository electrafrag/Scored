import React from 'react';
import {  } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { Press } from './Press';
import { T } from './Text';
import { Glass } from './Glass';
import { Beat } from './Motion';
import { colors } from '@/theme/tokens';

/** Horizontal selector. The active chip is lit from within by the chosen accent colour. */
export function Chips<V extends string | number>({ items, value, onChange }: { items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 18 }} style={{ flexGrow: 0 }}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Press key={String(it.id)} onPress={() => onChange(it.id)}>
            <Beat on={on} size={1.08}>
            <Glass variant="flat" radius={999} tint={on ? 'accent' : undefined} contentStyle={{ paddingHorizontal: 16, paddingVertical: 9 }}>
              <T k="caption" style={{ color: on ? '#fff' : colors.inkDim }}>{it.label}</T>
            </Glass>
            </Beat>
          </Press>
        );
      })}
    </ScrollView>
  );
}
