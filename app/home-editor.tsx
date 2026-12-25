import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react-native';
import { patch, useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { BLOCKS, Block, HOME, HomeLayout, LAYOUTS, LayoutScreen, SECTION_LABEL, move } from '@/theme/look';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors } from '@/theme/tokens';

const ROW = 66; // row height including the gap, used to turn a drag distance into a position

function Row({ label, hidden, index, count, onMove, onToggle }: { label: string; hidden: boolean; index: number; count: number; onMove: (from: number, to: number) => void; onToggle: () => void }) {
  const y = useSharedValue(0);
  const active = useSharedValue(false);
  const { reduced, scale } = useMotion();
  // Only the handle drags, so scrolling the page never rearranges anything.
  const drag = Gesture.Pan()
    .onStart(() => {
      active.value = true;
    })
    .onUpdate((e) => {
      y.value = e.translationY;
    })
    .onEnd(() => {
      const to = Math.max(0, Math.min(count - 1, index + Math.round(y.value / ROW)));
      if (to !== index) scheduleOnRN(onMove, index, to);
    })
    .onFinalize(() => {
      y.value = 0;
      active.value = false;
    });
  const lifted = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], zIndex: active.value ? 10 : 0, opacity: active.value ? 0.92 : 1 }));
  return (
    <Animated.View layout={reduced ? undefined : LinearTransition.duration(220 * scale)} style={[{ height: ROW, paddingBottom: 8 }, lifted]}>
      <Glass variant="flat" radius={18} contentStyle={{ height: ROW - 8, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14 }}>
        <GestureDetector gesture={drag}>
          <View accessibilityLabel={`Drag ${label}`} hitSlop={12} style={{ paddingVertical: 12 }}>
            <GripVertical size={20} color={colors.inkDim} />
          </View>
        </GestureDetector>
        <T k="headline" style={{ flex: 1, opacity: hidden ? 0.4 : 1 }}>{label}</T>
        <Press onPress={() => index > 0 && onMove(index, index - 1)} hitSlop={8} accessibilityLabel={`Move ${label} up`}>
          <ArrowUp size={18} color={index > 0 ? colors.inkDim : colors.inkFaint} />
        </Press>
        <Press onPress={() => index < count - 1 && onMove(index, index + 1)} hitSlop={8} accessibilityLabel={`Move ${label} down`}>
          <ArrowDown size={18} color={index < count - 1 ? colors.inkDim : colors.inkFaint} />
        </Press>
        <Press onPress={onToggle} hitSlop={8} accessibilityLabel={`${hidden ? 'Show' : 'Hide'} ${label}`}>
          {hidden ? <EyeOff size={20} color={colors.inkFaint} /> : <Eye size={20} color={colors.ink} />}
        </Press>
      </Glass>
    </Animated.View>
  );
}

const close = (r: ReturnType<typeof useRouter>) => (r.canGoBack() ? r.back() : r.replace('/'));

function Buttons({ onCancel, onDefault, onSave }: { onCancel: () => void; onDefault: () => void; onSave: () => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 26 }}>
      {([['Cancel', onCancel], ['Default', onDefault], ['Save', onSave]] as const).map(([label, onPress]) => (
        <Press key={label} onPress={onPress} style={{ flex: 1 }} accessibilityRole="button">
          <Glass variant="flat" radius={999} tint="accent" contentStyle={{ paddingVertical: 12, alignItems: 'center' }}>
            <T k="caption" style={{ color: '#fff' }}>{label}</T>
          </Glass>
        </Press>
      ))}
    </View>
  );
}

function Rows({ blocks, names, onChange }: { blocks: Block[]; names: Record<string, string>; onChange: (b: Block[]) => void }) {
  return (
    <>
      {blocks.map((s, i) => (
        <Row
          key={s.id}
          label={names[s.id]}
          hidden={s.hidden}
          index={i}
          count={blocks.length}
          onMove={(from, to) => onChange(move(blocks, from, to))}
          onToggle={() => onChange(blocks.map((x) => (x.id === s.id ? { ...x, hidden: !x.hidden } : x)))}
        />
      ))}
    </>
  );
}

function HomeForm() {
  const r = useRouter();
  const saved = useStore((s) => s.home);
  const [draft, setDraft] = useState<HomeLayout>(saved); // nothing changes until Save
  return (
    <Screen title="Home layout" back>
      <Rows blocks={draft.sections} names={SECTION_LABEL} onChange={(sections) => setDraft((d) => ({ ...d, sections: sections as HomeLayout['sections'] }))} />
      <Section title="Headlines shown">
        <Chips<3 | 5 | 8> items={[{ id: 3, label: '3' }, { id: 5, label: '5' }, { id: 8, label: '8' }]} value={draft.headlines} onChange={(headlines) => setDraft((d) => ({ ...d, headlines }))} />
      </Section>
      <Section title="Live match cards">
        <Chips<'compact' | 'large'> items={[{ id: 'compact', label: 'Compact' }, { id: 'large', label: 'Large' }]} value={draft.liveSize} onChange={(liveSize) => setDraft((d) => ({ ...d, liveSize }))} />
      </Section>
      <Buttons onCancel={() => close(r)} onDefault={() => setDraft(HOME)} onSave={() => { patch({ home: draft }); close(r); }} />
    </Screen>
  );
}

function BlockForm({ screen }: { screen: LayoutScreen }) {
  const r = useRouter();
  const saved = useStore((s) => s.layouts);
  const [draft, setDraft] = useState(saved[screen]);
  return (
    <Screen title={screen === 'team' ? 'Team page layout' : 'Match summary layout'} back>
      <Rows blocks={draft} names={BLOCKS[screen]} onChange={setDraft} />
      <Buttons onCancel={() => close(r)} onDefault={() => setDraft(LAYOUTS[screen])} onSave={() => { patch({ layouts: { ...saved, [screen]: draft } }); close(r); }} />
    </Screen>
  );
}

export default function LayoutEditor() {
  const { screen } = useLocalSearchParams<{ screen?: string }>();
  return screen === 'team' || screen === 'match' ? <BlockForm screen={screen} /> : <HomeForm />;
}
