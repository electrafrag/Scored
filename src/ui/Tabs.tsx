import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useMotion } from '@/state/useMotion';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Enter } from './Enter';
import { Press } from './Press';
import { T } from './Text';

/** Page sections in one bar, with a highlight that slides to the chosen one. */
export function Tabs<V extends string>({ items, value, onChange }: { items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const theme = useTheme();
  const { entrance, scale } = useMotion();
  const spots = useRef<Record<string, { x: number; width: number }>>({});
  const [measured, setMeasured] = useState(0);
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const at = spots.current[value];
    if (!at) return;
    const go = (to: number) => (entrance === 'off' || w.value === 0 ? to : withTiming(to, { duration: 260 * scale, easing: Easing.out(Easing.cubic) }));
    x.value = go(at.x);
    w.value = go(at.width);
    scroller.current?.scrollTo({ x: Math.max(0, at.x - 90), animated: entrance !== 'off' });
  }, [value, measured, entrance, scale, x, w]);

  const pill = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: x.value }] }));

  return (
    <View style={{ borderRadius: 18, backgroundColor: line(0.07), borderWidth: 1, borderColor: line(0.1), overflow: 'hidden' }}>
      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, padding: 4 }}>
        <View style={{ flexDirection: 'row', flexGrow: 1 }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 14, backgroundColor: theme.accent }, pill]} />
          {items.map((it) => (
            <View
              key={it.id}
              style={{ flexGrow: 1 }}
              onLayout={(e) => {
                const { x: at, width } = e.nativeEvent.layout;
                const old = spots.current[it.id];
                if (old && old.x === at && old.width === width) return;
                spots.current[it.id] = { x: at, width };
                setMeasured((n) => n + 1);
              }}
            >
              <Press onPress={() => onChange(it.id)} scale={0.94} accessibilityRole="tab" accessibilityState={{ selected: it.id === value }}>
                <View style={{ alignItems: 'center', paddingVertical: 9, paddingHorizontal: 13 }}>
                  <T k="caption" numberOfLines={1} style={{ color: it.id === value ? '#fff' : colors.inkDim }}>{it.label}</T>
                </View>
              </Press>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/** A tab's content, sliding in from the side the reader moved towards. */
export function Slide({ at, order, children, style }: { at: string; order: string[]; children: React.ReactNode; style?: object }) {
  const { entrance } = useMotion();
  const index = order.indexOf(at);
  const last = useRef(index);
  const way = useRef<'side' | 'left' | 'rise'>('rise');
  if (index !== last.current) {
    way.current = index > last.current ? 'side' : 'left';
    last.current = index;
  }
  return <Enter key={at} demo={entrance === 'off' ? 'off' : way.current} style={style}>{children}</Enter>;
}
