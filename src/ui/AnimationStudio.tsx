import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { patch, useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { Motion } from '@/theme/look';
import { ANIMS, AnimStyle, SPEEDS, VIVID, useTheme } from '@/theme/theme';
import { colors, line, scheme } from '@/theme/tokens';
import { Scene, Thumb } from './Backdrop';
import { Chips } from './Chips';
import { Enter } from './Enter';
import { Glass } from './Glass';
import { Launch } from './Launch';
import { Press } from './Press';
import { Section } from './Screen';
import { T } from './Text';

type Option = { id: string; name: string; about: string };
const o = (id: string, name: string, about: string): Option => ({ id, name, about });
const CARDS = [o('rise', 'Rise', 'Lifts into place'), o('drop', 'Drop', 'Settles from above'), o('side', 'Glide right', 'Slides in from the right'), o('left', 'Glide left', 'Slides in from the left'), o('zoom', 'Zoom', 'Grows gently'), o('pop', 'Pop', 'Grows with a small overshoot'), o('flip', 'Flip', 'Tips up into view'), o('swing', 'Swing', 'Swings in at an angle'), o('fade', 'Fade', 'Appears softly'), o('off', 'Off', 'No movement')];
const PAGES = [o('slide', 'Slide', 'In from the right'), o('ios', 'Layered', 'The old page drifts back'), o('left', 'From left', 'In from the left'), o('bottom', 'Sheet', 'Up from the bottom'), o('rise', 'Fade up', 'A short lift and fade'), o('fade', 'Fade', 'Cross fade'), o('none', 'Instant', 'No movement')];
const BUTTONS = [o('shrink', 'Shrink', 'Presses inwards'), o('sink', 'Sink', 'Moves down'), o('pop', 'Swell', 'Grows towards you'), o('tilt', 'Tilt', 'Leans slightly'), o('dim', 'Dim', 'Darkens'), o('off', 'Off', 'No reaction')];
const OPENING = [o('reveal', 'Reveal', 'The logo makes room for the name'), o('zoom', 'Zoom', 'The logo grows in'), o('spin', 'Spin', 'The logo turns in'), o('drop', 'Drop', 'The logo falls into place'), o('fade', 'Fade', 'A quiet fade'), o('snow', 'Snowfall', 'Snow falls as the name appears'), o('santa', 'Santa', 'The sleigh flies over the logo'), o('off', 'Off', 'Straight to the app')];
const BACKGROUNDS = ANIMS.map((a) => o(a.id, a.label, ''));

/** Counts up every `ms`, to replay a preview. */
function useLoop(ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

/** Draws a few thumbnails per step, so opening the list never freezes the screen. */
function Later({ i, children }: { i: number; children: React.ReactNode }) {
  const [on, setOn] = useState(i < 4);
  useEffect(() => {
    if (on) return;
    const t = setTimeout(() => setOn(true), 60 * Math.floor(i / 2));
    return () => clearTimeout(t);
  }, [on, i]);
  return on ? <>{children}</> : null;
}

const Bar = ({ w }: { w: `${number}%` }) => <View style={{ height: 9, width: w, borderRadius: 5, backgroundColor: line(0.16) }} />;
const MockCard = () => (
  <View style={{ padding: 12, gap: 8, borderRadius: 14, backgroundColor: line(0.07) }}>
    <Bar w="65%" />
    <Bar w="40%" />
  </View>
);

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
    const go = (to: number) => Animated.timing(v, { toValue: to, duration: kind === 'none' ? 0 : 340 * scale, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([Animated.delay(700), go(1), Animated.delay(900), go(0)]));
    a.start();
    return () => a.stop();
  }, [v, kind, scale]);
  const from = (a: number) => v.interpolate({ inputRange: [0, 1], outputRange: [a, 0] });
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={{ position: 'absolute', top: 20, left: 20, right: 20, gap: 8, transform: [{ translateX: kind === 'ios' ? v.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.3] }) : 0 }] }}><MockCard /><MockCard /></Animated.View>
      <Animated.View
        style={{
          position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: theme.base, padding: 20, gap: 8,
          opacity: kind === 'fade' || kind === 'none' || kind === 'rise' ? v : 1,
          transform: kind === 'slide' || kind === 'ios' ? [{ translateX: from(w) }] : kind === 'left' ? [{ translateX: from(-w) }] : kind === 'bottom' ? [{ translateY: from(230) }] : kind === 'rise' ? [{ translateY: from(40) }] : [],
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

type Tab = 'cards' | 'pages' | 'buttons' | 'opening' | 'background';
const TABS: { id: Tab; label: string }[] = [{ id: 'cards', label: 'Cards' }, { id: 'pages', label: 'Pages' }, { id: 'buttons', label: 'Buttons' }, { id: 'opening', label: 'Opening' }, { id: 'background', label: 'Background' }];

/** A large live stage, the choices underneath, and nothing changes until "Apply". Only the stage moves. */
function Studio({ tab }: { tab: Tab }) {
  const theme = useTheme();
  const m = useStore((s) => s.motion);
  const anim = useStore((s) => s.anim);
  const saved: Record<Tab, string> = { cards: m.entrance, pages: m.transition, buttons: m.press, opening: m.opening, background: anim };
  const items = { cards: CARDS, pages: PAGES, buttons: BUTTONS, opening: OPENING, background: BACKGROUNDS }[tab];
  const [picked, setPicked] = useState<Partial<Record<Tab, string>>>({});
  const [replay, setReplay] = useState(0);
  const pick = picked[tab] ?? saved[tab];
  const current = items.find((x) => x.id === pick) ?? items[0];
  const inUse = pick === saved[tab];
  const apply = () => {
    if (tab === 'background') return patch({ anim: pick as AnimStyle });
    const key = { cards: 'entrance', pages: 'transition', buttons: 'press', opening: 'opening' }[tab];
    patch({ motion: { ...m, [key]: pick } as Motion });
  };
  return (
    <View style={{ gap: 12 }}>
      <Glass plain variant="frost" radius={24} contentStyle={{ padding: 12, gap: 12 }}>
        <View key={`${tab}${replay}`} style={{ height: 230, borderRadius: 18, overflow: 'hidden', backgroundColor: theme.base, justifyContent: 'center' }}>
          {tab === 'cards' ? <EntrancePreview kind={pick as Motion['entrance']} />
            : tab === 'pages' ? <TransitionPreview kind={pick as Motion['transition']} />
            : tab === 'buttons' ? <PressPreview kind={pick as Motion['press']} />
            : tab === 'opening' ? <OpeningPreview kind={pick as Motion['opening']} />
            : <BackgroundPreview anim={pick as AnimStyle} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
          <View style={{ flex: 1 }}>
            <T k="headline">{current.name}</T>
            {current.about ? <T k="caption">{current.about}</T> : null}
          </View>
          <Press onPress={() => setReplay((n) => n + 1)} accessibilityRole="button">
            <View style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: line(0.08) }}><T k="caption">Replay</T></View>
          </Press>
          <Press onPress={() => !inUse && apply()} accessibilityRole="button">
            <View style={{ paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, backgroundColor: inUse ? line(0.08) : theme.accentFill }}>
              <T k="caption" style={{ color: inUse ? colors.inkDim : '#fff' }}>{inUse ? 'In use' : 'Apply'}</T>
            </View>
          </Press>
        </View>
      </Glass>
      <Press onPress={() => { const others = items.filter((x) => x.id !== pick && x.id !== 'off' && x.id !== 'none' && x.id !== 'still'); setPicked((p) => ({ ...p, [tab]: others[Math.floor(Math.random() * others.length)].id })); }} accessibilityRole="button">
        <View style={{ paddingVertical: 11, borderRadius: 999, alignItems: 'center', backgroundColor: line(0.08) }}><T k="headline" style={{ fontSize: 13 }}>Shuffle</T></View>
      </Press>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {items.map((x, n) => (
          <Press key={x.id} onPress={() => setPicked((p) => ({ ...p, [tab]: x.id }))} style={{ width: '48.5%' }} accessibilityRole="button" accessibilityState={{ selected: x.id === pick }}>
            <View style={{ minHeight: 68, padding: 12, borderRadius: 16, backgroundColor: line(x.id === pick ? 0.13 : 0.06), borderWidth: 1.5, borderColor: x.id === pick ? theme.accent : 'transparent' }}>
              {tab === 'background' ? (
                <View style={{ height: 76, borderRadius: 10, overflow: 'hidden', marginBottom: 8, backgroundColor: theme.base }}>
                  <Later i={n}><Thumb anim={x.id as AnimStyle} c1={theme.colors[0]} c2={theme.colors[1]} c3={theme.colors[2]} c4={theme.colors[3]} base={theme.base} w={150} h={76} /></Later>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T k="headline" style={{ fontSize: 14, flex: 1 }}>{x.name}</T>
                {x.id === saved[tab] ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent }} /> : null}
              </View>
              {x.about ? <T k="caption" numberOfLines={2} style={{ fontSize: 11, lineHeight: 14 }}>{x.about}</T> : null}
            </View>
          </Press>
        ))}
      </View>
    </View>
  );
}

export const BackgroundPicker = () => <Studio tab="background" />;

export function AnimationStudio() {
  const m = useStore((s) => s.motion);
  const { reduced } = useMotion();
  const [tab, setTab] = useState<Tab>('cards');
  const set = (p: Partial<Motion>) => patch({ motion: { ...m, ...p } });
  const onOff = [{ id: 'on' as const, label: 'On' }, { id: 'off' as const, label: 'Off' }];
  const option = <V extends string>(label: string, items: { id: V; label: string }[], value: V, onChange: (v: V) => void) => (
    <View style={{ gap: 6 }}>
      <T k="micro">{label}</T>
      <Chips<V> items={items} value={value} onChange={onChange} />
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      {reduced ? <T k="caption" style={{ color: colors.warn }}>Reduce motion is on, so the app itself will not animate.</T> : null}
      <Chips<Tab> items={TABS} value={tab} onChange={setTab} />
      <Studio tab={tab} />
      <Section title="Feel">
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
