import React, { useState } from 'react';
import { ScrollView } from 'react-native-gesture-handler';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { patch, useStore } from '@/state/store';
import { CARD_KINDS, CardKind, SURFACE, Surface, resolveSurface } from '@/theme/look';
import { SPEEDS, VIVID, useTheme } from '@/theme/theme';
import { colors, line, scheme } from '@/theme/tokens';
import { Scene } from './Backdrop';
import { Chips } from './Chips';
import { ColorPicker } from './ColorPicker';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

type Scope = 'all' | CardKind;
type Panel = 'looks' | 'material' | 'shape' | 'depth' | 'colour';
const PANELS: { id: Panel; label: string }[] = [{ id: 'looks', label: 'Looks' }, { id: 'material', label: 'Material' }, { id: 'shape', label: 'Shape' }, { id: 'depth', label: 'Depth' }, { id: 'colour', label: 'Colour' }];

/** Complete starting points. Each sets every option except the card colour. */
const LOOKS: { name: string; about: string; s: Omit<Surface, 'color'> }[] = [
  { name: 'Scored', about: 'The original', s: SURFACE },
  { name: 'Liquid', about: 'Bends the background', s: { ...SURFACE, style: 'glass', strength: 'medium', corners: 'round' } },
  { name: 'Frosted', about: 'Soft and see-through', s: { ...SURFACE, style: 'translucent', strength: 'low', border: 'thin', corners: 'round' } },
  { name: 'Solid', about: 'Flat and readable', s: { ...SURFACE, style: 'solid', shadow: 'soft' } },
  { name: 'Outline', about: 'Lines only', s: { ...SURFACE, style: 'minimal', border: 'thin', corners: 'sharp' } },
  { name: 'Bold', about: 'Thick edge, deep shadow', s: { ...SURFACE, style: 'opaque', border: 'thick', shadow: 'deep', contrast: 'high' } },
];

/** Colour behind the sample cards, so transparency can be seen. */
function Wash({ id }: { id: string }) {
  const theme = useTheme();
  return (
    <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={theme.colors[0]} stopOpacity="0.85" />
          <Stop offset="1" stopColor={theme.colors[1]} stopOpacity="0.5" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={theme.base} />
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
      <Circle cx="78%" cy="30%" r="22%" fill="#FFFFFF" fillOpacity="0.22" />
    </Svg>
  );
}

function Tile({ id, name, about, sf, on, shader, onPress }: { id: string; name: string; about?: string; sf: Surface; on: boolean; shader?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} style={{ width: '48.5%' }} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <View style={{ borderRadius: 18, borderWidth: 2, borderColor: on ? theme.accent : line(0.1), overflow: 'hidden' }}>
        <View style={{ height: 76, padding: 12, justifyContent: 'center' }}>
          <Wash id={`w${id}`} />
          <Glass preview={sf} plain={!shader} variant="frost" radius={20} contentStyle={{ padding: 10, gap: 6 }}>
            <View style={{ height: 7, width: '70%', borderRadius: 4, backgroundColor: line(0.55) }} />
            <View style={{ height: 6, width: '45%', borderRadius: 4, backgroundColor: line(0.3) }} />
          </Glass>
        </View>
        <View style={{ paddingHorizontal: 10, paddingVertical: 8, backgroundColor: line(on ? 0.12 : 0.05) }}>
          <T k="headline" style={{ fontSize: 13 }}>{name}</T>
          {about ? <T k="caption" numberOfLines={1} style={{ fontSize: 10.5 }}>{about}</T> : null}
        </View>
      </View>
    </Press>
  );
}

const Bar = ({ w, strong }: { w: number; strong?: boolean }) => <View style={{ height: strong ? 9 : 7, width: w, borderRadius: 5, backgroundColor: line(strong ? 0.6 : 0.28) }} />;

/** The shape of each kind of card, with no invented scores or names in it. */
function Sample({ kind }: { kind: Scope }) {
  const dot = (s: number) => <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: line(0.22) }} />;
  if (kind === 'table') return <>{[1, 2, 3].map((n) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T k="headline" style={{ width: 14, fontSize: 12 }}>{n}</T>{dot(18)}<View style={{ flex: 1 }}><Bar w={120 - n * 14} strong /></View><Bar w={18} /></View>)}</>;
  if (kind === 'news') return <><View style={{ height: 54, borderRadius: 10, backgroundColor: line(0.12) }} /><Bar w={220} strong /><Bar w={150} /></>;
  if (kind === 'nav') return <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>{[0, 1, 2, 3, 4].map((n) => <View key={n} style={{ alignItems: 'center', gap: 5 }}>{dot(20)}<Bar w={26} strong={n === 0} /></View>)}</View>;
  if (kind === 'profile') return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>{dot(54)}<View style={{ gap: 8 }}><Bar w={130} strong /><Bar w={90} /></View></View>;
  return (
    <>
      <T k="micro">Sample card</T>
      {['Home team', 'Away team'].map((n) => (
        <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {dot(26)}
          <T k="headline" style={{ flex: 1, fontSize: 15 }}>{n}</T>
          <T k="headline" style={{ fontSize: 18 }}>-</T>
        </View>
      ))}
    </>
  );
}

export function CardStyles() {
  const theme = useTheme();
  const [scope, setScope] = useState<Scope>('all');
  const [panel, setPanel] = useState<Panel>('looks');
  const [width, setWidth] = useState(0);
  const global = useStore((s) => s.surface);
  const overrides = useStore((s) => s.overrides);
  const anim = useStore((s) => s.anim);
  const speed = useStore((s) => s.speed);
  const vivid = useStore((s) => s.vividness);
  const own = scope === 'all' ? undefined : overrides[scope];
  const sf = resolveSurface(global, own);
  const stage = { key: anim, anim, colors: theme.colors, base: theme.base, k: VIVID[vivid] * (scheme === 'light' ? 0.34 : 1), speed: SPEEDS[speed] };

  // "All cards" edits the defaults only, so individual choices survive.
  const set = (p: Partial<Surface>) =>
    scope === 'all' ? patch({ surface: { ...global, ...p } }) : patch({ overrides: { ...overrides, [scope]: { ...own, ...p } } });
  const reset = () => {
    if (scope === 'all') return patch({ surface: SURFACE });
    const next = { ...overrides };
    delete next[scope];
    patch({ overrides: next });
  };

  const group = <K extends keyof Surface>(title: string, key: K, items: [Surface[K], string][], shader?: boolean) => (
    <View style={{ gap: 10 }}>
      <T k="headline" style={{ fontSize: 14 }}>{title}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {items.map(([value, name]) => (
          <Tile key={String(value)} id={`${key}${String(value)}`} name={name} sf={{ ...sf, [key]: value }} on={sf[key] === value} shader={shader || value === 'glass'} onPress={() => set({ [key]: value } as Partial<Surface>)} />
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {([{ id: 'all', label: 'All cards' }, ...CARD_KINDS] as { id: Scope; label: string }[]).map((k) => {
          const on = k.id === scope;
          return (
            <Press key={k.id} onPress={() => setScope(k.id)} accessibilityState={{ selected: on }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? theme.accentFill : line(0.07) }}>
                <T k="caption" style={{ color: on ? '#fff' : colors.inkDim }}>{k.label}</T>
                {k.id !== 'all' && overrides[k.id] ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? '#fff' : theme.accent }} /> : null}
              </View>
            </Press>
          );
        })}
      </ScrollView>

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 210, borderRadius: 26, overflow: 'hidden', backgroundColor: theme.base, borderWidth: 1, borderColor: line(0.12), justifyContent: 'center', paddingHorizontal: 22 }}>
        {width ? <View style={{ position: 'absolute', top: 0, left: 0 }}><Scene key={anim} look={stage} w={width} h={210} /></View> : null}
        <Glass preview={sf} variant="frost" radius={26} contentStyle={{ padding: 18, gap: 12 }}>
          <Sample kind={scope} />
        </Glass>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
        <T k="caption" style={{ flex: 1 }}>{scope === 'all' ? 'Changes apply to every card without its own style' : own ? 'These cards have their own style' : 'Following All cards'}</T>
        <Press onPress={reset} accessibilityRole="button">
          <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: line(0.08) }}>
            <T k="caption">{scope === 'all' ? 'Reset' : 'Follow all'}</T>
          </View>
        </Press>
      </View>

      <Press onPress={() => { const one = <V,>(l: V[]) => l[Math.floor(Math.random() * l.length)]; set({ style: one(['glass', 'translucent', 'solid', 'opaque', 'minimal']), strength: one(['low', 'medium', 'high']), corners: one(['sharp', 'default', 'round']), border: one(['auto', 'thin', 'thick', 'none']), shadow: one(['none', 'soft', 'deep']) }); }} accessibilityRole="button">
        <View style={{ paddingVertical: 11, borderRadius: 999, alignItems: 'center', backgroundColor: theme.accentFill }}><T k="headline" style={{ fontSize: 13, color: '#fff' }}>Surprise me</T></View>
      </Press>

      <Chips<Panel> items={PANELS} value={panel} onChange={setPanel} />

      {panel === 'looks' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
          {LOOKS.map((l) => (
            <Tile key={l.name} id={`look${l.name}`} name={l.name} about={l.about} sf={{ ...l.s, color: sf.color }} shader={l.s.style === 'glass'}
              on={(Object.keys(l.s) as (keyof Surface)[]).every((k) => k === 'color' || sf[k] === l.s[k as keyof typeof l.s])}
              onPress={() => set({ ...l.s, color: sf.color })} />
          ))}
        </View>
      ) : panel === 'material' ? (
        <>
          {group('Material', 'style', [['auto', 'Scored'], ['glass', 'Liquid glass'], ['translucent', 'Translucent'], ['opaque', 'Opaque'], ['solid', 'Solid'], ['minimal', 'Minimal']])}
          {sf.style === 'glass' || sf.style === 'translucent' ? group(sf.style === 'glass' ? 'Glass strength' : 'Opacity', 'strength', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], sf.style === 'glass') : null}
          {sf.style === 'glass' ? group('Blur', 'blur', [['light', 'Light'], ['strong', 'Strong']], true) : null}
        </>
      ) : panel === 'shape' ? (
        <>
          {group('Corners', 'corners', [['sharp', 'Sharp'], ['default', 'Standard'], ['round', 'Round']])}
          {group('Border', 'border', [['auto', 'Lit edge'], ['thin', 'Thin'], ['thick', 'Thick'], ['none', 'None']])}
          {group('Spacing inside', 'padding', [['compact', 'Compact'], ['default', 'Standard'], ['roomy', 'Roomy']])}
        </>
      ) : panel === 'depth' ? (
        <>
          {group('Shadow', 'shadow', [['none', 'None'], ['soft', 'Soft'], ['deep', 'Deep']])}
          {group('Text contrast', 'contrast', [['normal', 'Normal'], ['high', 'High']])}
        </>
      ) : (
        <View style={{ gap: 12 }}>
          <Chips<'theme' | 'own'> items={[{ id: 'theme', label: 'Follow theme' }, { id: 'own', label: 'Pick a colour' }]} value={sf.color ? 'own' : 'theme'} onChange={(v) => set({ color: v === 'own' ? (theme.accent.length === 7 ? theme.accent : '#3B82F6') : null })} />
          {sf.color ? <ColorPicker value={sf.color} onChange={(color) => set({ color })} /> : <T k="caption">Cards take their tint from your background colours.</T>}
        </View>
      )}
    </View>
  );
}
