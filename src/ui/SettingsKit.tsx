import React from 'react';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell, Database, Globe, Info, Layers, LayoutDashboard, Palette, Shuffle, SlidersHorizontal, Square, Wind } from 'lucide-react-native';
import { LANGS } from '@/i18n';
import { patch, useStore } from '@/state/store';
import { AnimStyle, ANIMS, useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Thumb } from './Backdrop';
import { Group, SettingsRow } from './SettingsRow';
import { Press } from './Press';
import { T } from './Text';

export const SETTINGS = {
  general: { label: 'Preferences', about: 'Sports, spacing, vibration and live updates', Icon: SlidersHorizontal },
  appearance: { label: 'Appearance', about: 'Themes, colours and backgrounds', Icon: Palette },
  cards: { label: 'Card styles', about: 'Material, shape and depth of every card', Icon: Square },
  motion: { label: 'Animations', about: 'How things move, with live previews', Icon: Wind },
  layout: { label: 'Layouts', about: 'Choose what shows, and in what order', Icon: LayoutDashboard },
  presets: { label: 'Presets', about: 'Save a whole look and switch in one tap', Icon: Layers },
  notifications: { label: 'Notifications', about: 'Alerts, the widget and closed-app checks', Icon: Bell },
  language: { label: 'Language', about: 'Menus and buttons', Icon: Globe },
  data: { label: 'Data and backup', about: 'Saved data, API key, backup', Icon: Database },
  about: { label: 'About and updates', about: 'Version, sources and privacy', Icon: Info },
} as const;
export type SettingsId = keyof typeof SETTINGS;

/** The settings menu: a plain list, saying what is chosen now. */
export function SettingsGrid() {
  const r = useRouter();
  const anim = useStore((s) => s.anim);
  const entrance = useStore((s) => s.motion.entrance);
  const lang = useStore((s) => s.lang);
  const presets = useStore((s) => s.presets.length);
  const style = useStore((s) => s.surface.style);
  const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
  const now: Partial<Record<SettingsId, string>> = {
    appearance: ANIMS.find((a) => a.id === anim)?.label,
    cards: style === 'auto' ? 'Scored' : cap(style),
    motion: cap(entrance),
    language: LANGS.find(([code]) => code === lang)?.[1],
    presets: presets ? `${presets} saved` : undefined,
  };
  return (
    <Group>
      {(Object.keys(SETTINGS) as SettingsId[]).map((id) => (
        <SettingsRow key={id} Icon={SETTINGS[id].Icon} label={SETTINGS[id].label} detail={now[id] ?? SETTINGS[id].about} onPress={() => r.push({ pathname: '/settings/[section]', params: { section: id } } as never)} />
      ))}
    </Group>
  );
}

/** One line under the title of each settings page. */
export function SettingsHeader({ id }: { id: SettingsId }) {
  return <T k="caption" style={{ marginHorizontal: 4, marginTop: -8 }}>{SETTINGS[id].about}</T>;
}

const THEMES: { name: string; c1: string; c2: string; anim: AnimStyle }[] = [
  { name: 'Match night', c1: '#7C3AED', c2: '#2563EB', anim: 'floodlights' },
  { name: 'Ultras', c1: '#DC2626', c2: '#F97316', anim: 'embers' },
  { name: 'Champions', c1: '#1D4ED8', c2: '#0EA5E9', anim: 'stars' },
  { name: 'Title party', c1: '#D4A017', c2: '#9333EA', anim: 'fireworks' },
  { name: 'Wet pitch', c1: '#0F766E', c2: '#1E3A8A', anim: 'rain' },
  { name: 'Sunset drive', c1: '#DB2777', c2: '#7C3AED', anim: 'sunset' },
  { name: 'Space', c1: '#4338CA', c2: '#BE185D', anim: 'meteors' },
  { name: 'Back of the net', c1: '#059669', c2: '#0EA5E9', anim: 'hexagons' },
  { name: 'Magma', c1: '#B91C1C', c2: '#C2410C', anim: 'lava' },
  { name: 'The show', c1: '#C026D3', c2: '#06B6D4', anim: 'beams' },
];

/** Colours and a background together, each shown as it looks. */
export function ThemeGallery() {
  const theme = useTheme();
  const anim = useStore((s) => s.anim);
  const c1 = useStore((s) => s.color1);
  const c2 = useStore((s) => s.color2);
  const apply = (t: (typeof THEMES)[number]) => patch({ colorMode: 'two', color1: t.c1, color2: t.c2, anim: t.anim, beforeXmas: null });
  return (
    <View style={{ gap: 10 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {THEMES.map((t) => {
          const on = anim === t.anim && c1 === t.c1 && c2 === t.c2;
          return (
            <Press key={t.name} onPress={() => apply(t)} accessibilityState={{ selected: on }}>
              <View style={{ width: 104, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: on ? theme.accent : line(0.14) }}>
                <View style={{ width: 100, height: 150, overflow: 'hidden', backgroundColor: '#07060F' }}>
                  <Thumb anim={t.anim} c1={t.c1} c2={t.c2} c3={t.c1} c4={t.c2} base="#07060F" w={100} h={150} />
                </View>
                <T k="caption" numberOfLines={1} style={{ padding: 7, textAlign: 'center', color: on ? colors.ink : colors.inkDim }}>{t.name}</T>
              </View>
            </Press>
          );
        })}
      </ScrollView>
      <Press onPress={() => apply(THEMES[Math.floor(Math.random() * THEMES.length)])}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 14, backgroundColor: line(0.07) }}>
          <Shuffle size={16} color={colors.ink} />
          <T k="headline" style={{ fontSize: 13 }}>Random theme</T>
        </View>
      </Press>
    </View>
  );
}

/** A small swatch of a saved or built-in look. */
export function LookSwatch({ c1, c2 }: { c1: string; c2: string }) {
  return (
    <Svg width={34} height={34}>
      <Defs>
        <LinearGradient id={`p${c1.slice(1)}${c2.slice(1)}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="1" stopColor={c2} />
        </LinearGradient>
      </Defs>
      <Rect width={34} height={34} rx={11} fill={`url(#p${c1.slice(1)}${c2.slice(1)})`} />
      <Circle cx={25} cy={9} r={5} fill="#FFFFFF" fillOpacity={0.35} />
    </Svg>
  );
}
