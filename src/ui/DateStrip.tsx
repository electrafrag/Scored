import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const dayAt = (offset: number) => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate() + offset);
};
const offsetOf = (d: Date) => Math.round((midnight(d).getTime() - midnight(new Date()).getTime()) / 86400000);

const CELL = 46;
const GAP = 4;

function Month({ offset, onPick, onClose }: { offset: number; onPick: (n: number) => void; onClose: () => void }) {
  const theme = useTheme();
  const [month, setMonth] = useState(() => new Date(dayAt(offset).getFullYear(), dayAt(offset).getMonth(), 1));
  const lead = (month.getDay() + 6) % 7; // weeks start on Monday
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const arrow = (n: number) => (
    <Press onPress={() => move(n)} style={{ padding: 10 }} scale={0.85}>
      {n < 0 ? <ChevronLeft color={colors.ink} size={20} /> : <ChevronRight color={colors.ink} size={20} />}
    </Press>
  );
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} accessibilityLabel="Close" />
      <View style={{ backgroundColor: colors.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 16, paddingBottom: 34 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingBottom: 8 }}>
              <T k="title">Choose a date</T>
              <Press onPress={onClose} accessibilityLabel="Close" hitSlop={10}><X size={22} color={colors.inkDim} /></Press>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {arrow(-1)}
              <T k="title" style={{ fontSize: 18 }}>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</T>
              {arrow(1)}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <T key={d} k="micro" style={{ flex: 1, textAlign: 'center', fontSize: 9 }}>{d}</T>)}
            </View>
            <Animated.View key={month.getTime()} entering={FadeIn.duration(200)} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {cells.map((n, i) => {
                const o = n ? offsetOf(new Date(month.getFullYear(), month.getMonth(), n)) : null;
                const on = o === offset;
                return (
                  <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
                    {o === null ? null : (
                      <Press onPress={() => { onPick(o); onClose(); }} scale={0.85} style={{ flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.accent : 'transparent', borderWidth: o === 0 && !on ? 1 : 0, borderColor: theme.accentSoft }}>
                        <T k="headline" style={{ fontSize: 14, color: on ? '#fff' : colors.inkDim }}>{n}</T>
                      </Press>
                    )}
                  </View>
                );
              })}
            </Animated.View>
            <Press onPress={() => { onPick(0); onClose(); }} style={{ alignSelf: 'center', padding: 10 }}>
              <T k="headline" style={{ color: theme.accentSoft, fontSize: 14 }}>Jump to today</T>
            </Press>
      </View>
    </Modal>
  );
}

/** A sliding strip of days with a full calendar one tap away. */
export function DateStrip({ offset, onChange }: { offset: number; onChange: (n: number) => void }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [open, setOpen] = useState(false);
  // keep two weeks either side; a date picked far away re-centres the strip on it
  const centre = Math.abs(offset) <= 14 ? 0 : offset;
  const days = Array.from({ length: 29 }, (_, i) => centre + i - 14);
  const x = Math.max(0, (offset - centre + 14) * (CELL + GAP) - (width - 98 - CELL) / 2);

  useEffect(() => {
    const t = setTimeout(() => ref.current?.scrollTo({ x, animated: true }), 30);
    return () => clearTimeout(t);
  }, [x]);

  const at = (offset - centre + 14) * (CELL + GAP);
  const slide = useSharedValue(at);
  useEffect(() => {
    slide.value = withTiming(at, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [at, slide]);
  const marker = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Glass variant="flat" radius={18} style={{ flex: 1 }} contentStyle={{ padding: 4 }}>
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentOffset={{ x, y: 0 }} contentContainerStyle={{ gap: GAP }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, width: CELL, borderRadius: 14, backgroundColor: theme.accent }, marker]} />
          {days.map((o) => {
            const d = dayAt(o);
            const on = o === offset;
            const ink = on ? '#fff' : o === 0 ? theme.accentSoft : colors.inkDim;
            return (
              <Press key={o} onPress={() => onChange(o)} style={{ width: CELL }} scale={0.9}>
                <View style={{ alignItems: 'center', paddingVertical: 6, gap: 1 }}>
                  <T k="micro" style={{ fontSize: 9, letterSpacing: 0.6, color: on ? '#fff' : colors.inkFaint }}>{d.toLocaleDateString([], { weekday: 'short' })}</T>
                  <T k="title" style={{ fontSize: 16, color: ink }}>{d.getDate()}</T>
                  <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: o === 0 ? (on ? '#fff' : theme.accentSoft) : 'transparent' }} />
                </View>
              </Press>
            );
          })}
        </ScrollView>
      </Glass>
      <Press onPress={() => setOpen(true)} accessibilityLabel="Open calendar">
        <View style={{ width: 46, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: line(0.07) }}>
          <CalendarDays size={20} color={colors.ink} />
        </View>
      </Press>
      {open ? <Month offset={offset} onPick={onChange} onClose={() => setOpen(false)} /> : null}
    </View>
  );
}
