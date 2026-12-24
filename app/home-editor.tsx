import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react-native';
import { patch, useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { HOME, HomeLayout, SECTION_LABEL, SectionId, move } from '@/theme/look';
import { Screen } from '@/ui/Screen';
import { Button, Group, Segmented } from '@/ui/settings';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors } from '@/theme/tokens';

const ROW = 66; // row height including the gap, used to turn a drag distance into a position

function Row({ id, hidden, index, count, onMove, onToggle }: { id: SectionId; hidden: boolean; index: number; count: number; onMove: (from: number, to: number) => void; onToggle: () => void }) {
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
          <View accessibilityLabel={`Drag ${SECTION_LABEL[id]}`} hitSlop={12} style={{ paddingVertical: 12 }}>
            <GripVertical size={20} color={colors.inkDim} />
          </View>
        </GestureDetector>
        <T k="headline" style={{ flex: 1, opacity: hidden ? 0.4 : 1 }}>{SECTION_LABEL[id]}</T>
        <Press onPress={() => index > 0 && onMove(index, index - 1)} hitSlop={8} accessibilityLabel={`Move ${SECTION_LABEL[id]} up`}>
          <ArrowUp size={18} color={index > 0 ? colors.inkDim : colors.inkFaint} />
        </Press>
        <Press onPress={() => index < count - 1 && onMove(index, index + 1)} hitSlop={8} accessibilityLabel={`Move ${SECTION_LABEL[id]} down`}>
          <ArrowDown size={18} color={index < count - 1 ? colors.inkDim : colors.inkFaint} />
        </Press>
        <Press onPress={onToggle} hitSlop={8} accessibilityLabel={`${hidden ? 'Show' : 'Hide'} ${SECTION_LABEL[id]}`}>
          {hidden ? <EyeOff size={20} color={colors.inkFaint} /> : <Eye size={20} color={colors.ink} />}
        </Press>
      </Glass>
    </Animated.View>
  );
}

export default function HomeEditor() {
  const r = useRouter();
  const saved = useStore((s) => s.home);
  const [draft, setDraft] = useState<HomeLayout>(saved); // nothing changes until Save
  const close = () => (r.canGoBack() ? r.back() : r.replace('/'));
  return (
    <Screen title="Home layout" back>
      <T k="caption" style={{ marginBottom: 14 }}>Drag the handle to reorder. Tap the eye to hide a section.</T>
      {draft.sections.map((s, i) => (
        <Row
          key={s.id}
          id={s.id}
          hidden={s.hidden}
          index={i}
          count={draft.sections.length}
          onMove={(from, to) => setDraft((d) => ({ ...d, sections: move(d.sections, from, to) }))}
          onToggle={() => setDraft((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? { ...x, hidden: !x.hidden } : x)) }))}
        />
      ))}
      <Group title="Headlines on Home">
        <Segmented<3 | 5 | 8> label="How many" items={[{ id: 3, label: '3' }, { id: 5, label: '5' }, { id: 8, label: '8' }]} value={draft.headlines} onChange={(headlines) => setDraft((d) => ({ ...d, headlines }))} />
      </Group>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 26 }}>
        <Button quiet label="Default" onPress={() => setDraft(HOME)} />
        <Button quiet label="Cancel" onPress={close} />
        <Button label="Save" onPress={() => { patch({ home: draft }); close(); }} />
      </View>
    </Screen>
  );
}
