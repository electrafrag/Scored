import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { hexToHsv, Hsv, hsvToHex } from '@/theme/color';
import { isHex } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';

const HUES = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Drag or tap anywhere on the area; reports the position from 0 to 1. Takes the touch from the scroll view. */
function Drag({ onMove, onEnd, children, height }: { onMove: (x: number, y: number) => void; onEnd: () => void; children: (w: number) => React.ReactNode; height: number }) {
  const [w, setW] = useState(0);
  const at = (e: { x: number; y: number }) => w && onMove(clamp(e.x / w), clamp(e.y / height));
  const pan = Gesture.Pan().runOnJS(true).minDistance(0).shouldCancelWhenOutside(false).onBegin(at).onUpdate(at).onFinalize(onEnd);
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w ? children(w) : null}
      </View>
    </GestureDetector>
  );
}

const Knob = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left: x - 13, top: y - 13, width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: '#fff', backgroundColor: color, elevation: 4 }} />
);

/** Full colour picker: shade square, hue bar and hex code. The app is only updated when the finger lifts. */
export function ColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  // held separately so the hue survives a trip through black or white
  const [state, setState] = useState<{ of: string; hsv: Hsv }>(() => ({ of: value, hsv: hexToHsv(value) }));
  const hsv = state.of === value ? state.hsv : hexToHsv(value);
  const hex = hsvToHex(hsv);
  const move = (p: Partial<Hsv>) => setState({ of: value, hsv: { ...hsv, ...p } });
  const latest = React.useRef(hex);
  latest.current = hex;
  const commit = () => {
    // the last move may not have been drawn yet, so wait a tick before reading it
    setTimeout(() => {
      const next = latest.current;
      setState((s) => ({ of: next, hsv: s.hsv }));
      onChange(next);
      Haptics.selectionAsync().catch(() => {});
    }, 0);
  };
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <View style={{ gap: 14 }}>
      <Drag height={170} onMove={(x, y) => move({ s: x, v: 1 - y })} onEnd={commit}>
        {(w) => (
          <>
            <View style={{ borderRadius: 16, overflow: 'hidden' }}>
              <Svg width={w} height={170}>
                <Defs>
                  <LinearGradient id="cpWhite" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                  </LinearGradient>
                  <LinearGradient id="cpBlack" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                    <Stop offset="1" stopColor="#000000" stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                <Rect width={w} height={170} fill={hsvToHex({ h: hsv.h, s: 1, v: 1 })} />
                <Rect width={w} height={170} fill="url(#cpWhite)" />
                <Rect width={w} height={170} fill="url(#cpBlack)" />
              </Svg>
            </View>
            <Knob x={hsv.s * w} y={(1 - hsv.v) * 170} color={hex} />
          </>
        )}
      </Drag>
      <Drag height={28} onMove={(x) => move({ h: x * 359.9 })} onEnd={commit}>
        {(w) => (
          <>
            <View style={{ marginTop: 5, borderRadius: 9, overflow: 'hidden' }}>
              <Svg width={w} height={18}>
                <Defs>
                  <LinearGradient id="cpHue" x1="0" y1="0" x2="1" y2="0">
                    {HUES.map((c, i) => <Stop key={i} offset={`${i / 6}`} stopColor={c} />)}
                  </LinearGradient>
                </Defs>
                <Rect width={w} height={18} fill="url(#cpHue)" />
              </Svg>
            </View>
            <Knob x={(hsv.h / 360) * w} y={14} color={hsvToHex({ h: hsv.h, s: 1, v: 1 })} />
          </>
        )}
      </Drag>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: hex, borderWidth: 1, borderColor: line(0.3) }} />
        <TextInput
          value={typed ?? hex}
          onChangeText={(t) => {
            const next = t.startsWith('#') ? t : `#${t}`;
            setTyped(next);
            if (isHex(next)) onChange(next.toUpperCase());
          }}
          onBlur={() => setTyped(null)}
          maxLength={7}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Colour code"
          style={{ flex: 1, color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: line(0.07) }}
        />
      </View>
    </View>
  );
}
