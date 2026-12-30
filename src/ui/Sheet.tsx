import React, { useCallback, useEffect } from 'react';
import { Modal, Pressable, StyleProp, View, ViewStyle, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { useMotion } from '@/state/useMotion';
import { SPRING } from '@/theme/motion';
import { colors, line } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';

/**
 * The one bottom sheet: the page dims while the panel springs up, and it can be dragged back down by
 * its top. `children` receives `close`, which animates out before telling the parent.
 */
export function Sheet({ title, head, onClose, children, style, color }: {
  title?: string;
  head?: React.ReactNode; // replaces the title
  onClose: () => void;
  children: (close: (then?: () => void) => void) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
}) {
  const { height } = useWindowDimensions();
  const { reduced, scale } = useMotion();
  const y = useSharedValue(reduced ? 0 : height);
  const dim = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (reduced) return;
    y.value = withSpring(0, { ...SPRING, stiffness: SPRING.stiffness / (scale * scale), overshootClamping: true });
    dim.value = withTiming(1, { duration: 220 * scale });
  }, [y, dim, reduced, scale]);

  const close = useCallback((then?: () => void) => {
    const done = () => {
      onClose();
      then?.();
    };
    if (reduced) return done();
    dim.value = withTiming(0, { duration: 180 * scale });
    y.value = withTiming(height, { duration: 200 * scale, easing: Easing.in(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(done)();
    });
  }, [onClose, reduced, scale, height, y, dim]);

  const drag = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      y.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 800) runOnJS(close)();
      else y.value = withSpring(0, { ...SPRING, overshootClamping: true });
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const shade = useAnimatedStyle(() => ({ opacity: dim.value }));

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.58)' }, shade]}>
          <Pressable style={{ flex: 1 }} onPress={() => close()} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View style={[{ maxHeight: '80%', backgroundColor: color ?? colors.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: line(0.14), paddingHorizontal: 18, paddingBottom: 30 }, style, panel]}>
          <GestureDetector gesture={drag}>
            <View>
              <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: line(0.25), marginTop: 9, marginBottom: 10 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <View style={{ flex: 1 }}>{head ?? <T k="title">{title}</T>}</View>
                <Press onPress={() => close()} accessibilityLabel="Close" hitSlop={10}><X size={22} color={colors.inkDim} /></Press>
              </View>
            </View>
          </GestureDetector>
          {children(close)}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
