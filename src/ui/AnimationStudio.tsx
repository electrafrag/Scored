import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { patch, useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { ENTRANCES, Motion, OPENINGS, PRESSES, TRANSITIONS } from '@/theme/look';
import { ANIMS, AnimStyle, SPEEDS, VIVID, useTheme } from '@/theme/theme';
import { colors, line, scheme } from '@/theme/tokens';
import { Scene } from './Backdrop';
import { Chips } from './Chips';
import { Enter } from './Enter';
import { Glass } from './Glass';
import { Launch } from './Launch';
import { Press } from './Press';
import { Section } from './Screen';
import { T } from './Text';

const NAMES: Record<string, string> = { rise: 'Rise', fade: 'Fade', zoom: 'Zoom', side: 'From the side', off: 'Off', shrink: 'Shrink', sink: 'Sink', dim: 'Dim', slide: 'Slide', bottom: 'From below', none: 'None', reveal: 'Reveal' };
const chips = <V extends string>(list: readonly V[]) => list.map((id) => ({ id, label: NAMES[id] ?? id }));

/** Counts up every `ms`, to replay a preview. */
function useLoop(ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

const Bar = ({ w }: { w: `${number}%` }) => <View style={{ height: 9, width: w, borderRadius: 5, backgroundColor: line(0.16) }} />;
const MockCard = () => (
  <View style={{ padding: 12, gap: 8, borderRadius: 14, backgroundColor: line(0.07) }}>
    <Bar w="65%" />
    <Bar w="40%" />
  </View>
);

/** Pick to preview; nothing changes in the app until "Use this". */
function Picker<V extends string>({ title, items, saved, onUse, preview }: { title: string; items: { id: V; label: string }[]; saved: V; onUse: (v: V) => void; preview: (v: V) => React.ReactNode }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<V>(saved);
  const label = items.find((i) => i.id === saved)?.label ?? saved;
  return (
    <Glass variant="frost" radius={22} style={{ marginBottom: 12 }} contentStyle={{ padding: 16, gap: 12 }}>
      <Press onPress={() => { setPick(saved); setOpen(!open); }} accessibilityRole="button">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T k="headline" style={{ fontSize: 14 }}>{title}</T>
          <T k="caption" style={{ color: theme.accentSoft }}>{open ? 'Close' : label}</T>
        </View>
      </Press>
      {/* only the open preview runs, so this screen stays light */}
      {open ? (
        <>
          <View style={{ height: 190, borderRadius: 18, overflow: 'hidden', backgroundColor: theme.base, justifyContent: 'center' }}>{preview(pick)}</View>
          <Chips<V> items={items} value={pick} onChange={setPick} />
          <Press onPress={() => pick !== saved && onUse(pick)} accessibilityRole="button">
            <View style={{ alignItems: 'center', paddingVertical: 12, borderRadius: 999, backgroundColor: pick === saved ? line(0.08) : theme.accentFill }}>
              <T k="caption" style={{ color: pick === saved ? colors.inkDim : '#fff' }}>{pick === saved ? 'In use' : 'Use this'}</T>
            </View>
          </Press>
        </>
      ) : null}
    </Glass>
  );
}

function EntrancePreview({ kind }: { kind: Motion['entrance'] }) {
  const n = useLoop(2000);
  return (
    <View key={`${kind}${n}`} style={{ paddingHorizontal: 20, gap: 8 }}>
      {[0, 1, 2].map((i) => <Enter key={i} i={i} demo={kind}><MockCard /></Enter>)}
    </View>
  );
}

function PressPreview({ kind }: { kind: Motion['press'] }) {
  return (
    <View style={{ paddingHorizontal: 40, gap: 14 }}>
      <Press demo={kind} scale={0.92}><MockCard /></Press>
      <T k="caption" style={{ textAlign: 'center' }}>Press and hold the card</T>
    </View>
  );
}

function TransitionPreview({ kind }: { kind: Motion['transition'] }) {
  const theme = useTheme();
  const { scale } = useMotion();
  const v = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(300);
  useEffect(() => {
    v.setValue(0);
    const go = (to: number) => Animated.timing(v, { toValue: to, duration: kind === 'none' ? 0 : 320 * scale, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([Animated.delay(700), go(1), Animated.delay(900), go(0)]));
    a.start();
    return () => a.stop();
  }, [v, kind, scale]);
  const from = (a: number) => v.interpolate({ inputRange: [0, 1], outputRange: [a, 0] });
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ position: 'absolute', top: 20, left: 20, right: 20, gap: 8 }}><MockCard /><MockCard /></View>
      <Animated.View
        style={{
          position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.base, padding: 20, gap: 8,
          opacity: kind === 'fade' || kind === 'none' ? v : 1,
          transform: kind === 'slide' ? [{ translateX: from(w) }] : kind === 'bottom' ? [{ translateY: from(190) }] : [],
        }}
      >
        <View style={{ height: 70, borderRadius: 16, backgroundColor: theme.accentFill }} />
        <MockCard />
      </Animated.View>
    </View>
  );
}

function OpeningPreview({ kind }: { kind: Motion['opening'] }) {
  const n = useLoop(2400);
  return kind === 'off' ? <T k="caption" style={{ textAlign: 'center' }}>The app opens straight away</T> : <Launch key={`${kind}${n}`} demo={kind} />;
}

function BackgroundPreview({ anim }: { anim: AnimStyle }) {
  const theme = useTheme();
  const vivid = useStore((s) => s.vividness);
  const speed = useStore((s) => s.speed);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const look = { key: anim, anim, colors: theme.colors, base: theme.base, k: VIVID[vivid] * (scheme === 'light' ? 0.34 : 1), speed: SPEEDS[speed] };
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w ? <Scene key={anim} look={look} w={size.w} h={size.h} /> : null}
    </View>
  );
}

export function BackgroundPicker() {
  const anim = useStore((s) => s.anim);
  return <Picker<AnimStyle> title="Background animation" items={ANIMS} saved={anim} onUse={(v) => patch({ anim: v })} preview={(v) => <BackgroundPreview anim={v} />} />;
}

export function AnimationStudio() {
  const m = useStore((s) => s.motion);
  const { reduced } = useMotion();
  const set = (p: Partial<Motion>) => patch({ motion: { ...m, ...p } });
  const onOff = [{ id: 'on' as const, label: 'On' }, { id: 'off' as const, label: 'Off' }];
  const option = <V extends string>(label: string, items: { id: V; label: string }[], value: V, onChange: (v: V) => void) => (
    <View style={{ gap: 6 }}>
      <T k="micro">{label}</T>
      <Chips<V> items={items} value={value} onChange={onChange} />
    </View>
  );
  return (
    <View>
      {reduced ? <T k="caption" style={{ marginBottom: 12, color: colors.warn }}>Reduce motion is on, so the app itself will not animate.</T> : null}
      <Picker title="Opening animation" items={chips(OPENINGS)} saved={m.opening} onUse={(opening) => set({ opening })} preview={(v) => <OpeningPreview kind={v} />} />
      <Picker title="Cards appearing" items={chips(ENTRANCES)} saved={m.entrance} onUse={(entrance) => set({ entrance })} preview={(v) => <EntrancePreview kind={v} />} />
      <Picker title="Opening a page" items={chips(TRANSITIONS)} saved={m.transition} onUse={(transition) => set({ transition })} preview={(v) => <TransitionPreview kind={v} />} />
      <Picker title="Pressing a button" items={chips(PRESSES)} saved={m.press} onUse={(press) => set({ press })} preview={(v) => <PressPreview kind={v} />} />
      <BackgroundPicker />
      <Section title="More">
        <View style={{ gap: 14 }}>
          {option('Speed', [{ id: 'fast', label: 'Fast' }, { id: 'normal', label: 'Normal' }, { id: 'slow', label: 'Slow' }], m.speed, (speed) => set({ speed }))}
          {option('Swipe animation between tabs', onOff, m.tabs ? 'on' : 'off', (v) => set({ tabs: v === 'on' }))}
          {option('Loading pulse', onOff, m.shimmer ? 'on' : 'off', (v) => set({ shimmer: v === 'on' }))}
          {option('Reduce motion', [{ id: 'system', label: 'Follow phone' }, { id: 'on', label: 'On' }, { id: 'off', label: 'Off' }], m.reduce, (reduce) => set({ reduce }))}
        </View>
      </Section>
    </View>
  );
}
