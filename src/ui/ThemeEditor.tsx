import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ANIMS, PRESETS, AnimStyle, ColorMode, Speed, hsl, isHex, useTheme } from '@/theme/theme';
import { patch, useStore } from '@/state/store';
import { colors, font } from '@/theme/tokens';
import { Chips } from './Chips';
import { Press } from './Press';
import { T } from './Text';

const HUES = [0, 24, 46, 100, 150, 178, 200, 224, 264, 320];
const SHADES = [0.74, 0.64, 0.54, 0.42, 0.3];
const GRID = [
  ...SHADES.map((l) => HUES.map((h) => hsl(h, 0.82, l))),
  Array.from({ length: HUES.length }, (_, i) => hsl(220, 0.08, 0.92 - i * 0.082)),
];

function Swatch({ c1, c2, size, on }: { c1: string; c2: string; size: number; on: boolean }) {
  const id = `sw${c1.slice(1)}${c2.slice(1)}`;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0.4" stopColor={c1} />
          <Stop offset="0.6" stopColor={c2} />
        </LinearGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={`url(#${id})`} stroke={on ? '#fff' : 'rgba(255,255,255,0.3)'} strokeWidth={on ? 2.5 : 1} />
    </Svg>
  );
}

const Label = ({ children }: { children: string }) => <T k="micro" style={{ marginBottom: -6 }}>{children}</T>;

/** Background colours (one or two, from a grid or a hex code), animation style, speed and brightness. */
export function ThemeEditor() {
  const theme = useTheme();
  const mode = useStore((s) => s.colorMode);
  const c1 = useStore((s) => s.color1);
  const c2 = useStore((s) => s.color2);
  const anim = useStore((s) => s.anim);
  const speed = useStore((s) => s.speed);
  const vivid = useStore((s) => s.vividness);
  const [slot, setSlot] = useState<1 | 2>(1);
  const editing = mode === 'two' ? slot : 1;
  const current = editing === 1 ? c1 : c2;
  // What is being typed, shown only while it still belongs to the colour on screen.
  const [draft, setDraft] = useState({ of: current, text: current });
  const hexText = draft.of === current ? draft.text : current;

  const pick = (c: string) => {
    Haptics.selectionAsync().catch(() => {});
    patch(editing === 1 ? { color1: c } : { color2: c });
  };

  return (
    <View style={{ gap: 16 }}>
      <Label>Colours</Label>
      <Chips<ColorMode> items={[{ id: 'one', label: 'One colour' }, { id: 'two', label: 'Two colours' }]} value={mode} onChange={(m) => patch({ colorMode: m })} />
      {mode === 'two' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([1, 2] as const).map((n) => (
            <Press key={n} onPress={() => setSlot(n)} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: editing === n ? 2 : 0.6, borderColor: editing === n ? '#fff' : 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(255,255,255,0.05)' }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: n === 1 ? c1 : c2 }} />
                <T k="caption" style={{ color: editing === n ? '#fff' : colors.inkDim }}>Colour {n}</T>
              </View>
            </Press>
          ))}
        </View>
      ) : null}
      <View style={{ gap: 4 }}>
        {GRID.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
            {row.map((c) => {
              const on = c.toUpperCase() === current.toUpperCase();
              return (
                <Pressable key={c} onPress={() => pick(c)} accessibilityLabel={`Colour ${c}`} style={{ flex: 1, aspectRatio: 1, borderRadius: 8, backgroundColor: c, borderWidth: on ? 2.5 : 0.5, borderColor: on ? '#fff' : 'rgba(255,255,255,0.18)' }} />
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: isHex(hexText) ? hexText : current, borderWidth: 0.6, borderColor: 'rgba(255,255,255,0.3)' }} />
        <TextInput
          value={hexText}
          onChangeText={(t) => {
            const v = t.startsWith('#') ? t : `#${t}`;
            const full = isHex(v);
            setDraft({ of: full ? v.toUpperCase() : current, text: v });
            if (full) pick(v.toUpperCase());
          }}
          maxLength={7}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="#7C3AED"
          placeholderTextColor={colors.inkFaint}
          style={{ flex: 1, color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.07)' }}
          selectionColor={theme.accentSoft}
        />
        <T k="caption">Any hex code</T>
      </View>
      <Label>Ready-made</Label>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {PRESETS.map((p) => (
          <Press key={p.id} accessibilityLabel={p.name} onPress={() => patch({ colorMode: 'two', color1: p.c1, color2: p.c2 })}>
            <Swatch c1={p.c1} c2={p.c2} size={40} on={mode === 'two' && c1 === p.c1 && c2 === p.c2} />
          </Press>
        ))}
      </View>
      <Label>Animation</Label>
      <Chips<AnimStyle> items={ANIMS} value={anim} onChange={(v) => patch({ anim: v })} />
      <Label>Speed</Label>
      <Chips<Speed> items={[{ id: 'slow', label: 'Slow' }, { id: 'normal', label: 'Normal' }, { id: 'fast', label: 'Fast' }]} value={speed} onChange={(v) => patch({ speed: v })} />
      <Label>Brightness</Label>
      <Chips<'soft' | 'normal' | 'vivid'> items={[{ id: 'soft', label: 'Soft' }, { id: 'normal', label: 'Normal' }, { id: 'vivid', label: 'Vivid' }]} value={vivid} onChange={(v) => patch({ vividness: v })} />
    </View>
  );
}
