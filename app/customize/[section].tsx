import React, { useState } from 'react';
import { Alert, Share, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { patch, getState, useStore } from '@/state/store';
import { BUILT_IN, DEFAULT_LOOK, UserPreset, lookOf, makeBackup, readBackup } from '@/state/presets';
import { CARD_KINDS, CardKind, Motion, SURFACE, Surface, SurfaceStyle, resolveSurface } from '@/theme/look';
import { clearApiCache, requestsRemaining } from '@/data/apisports';
import { clearEspnCache } from '@/data/espnStats';
import { Screen } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { ThemeEditor } from '@/ui/ThemeEditor';
import { Button, Group, Segmented, ToggleRow, input } from '@/ui/settings';
import { colors } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

const COLORS: (string | null)[] = [null, '#111118', '#1E293B', '#3B0764', '#0C4A6E', '#064E3B', '#7F1D1D'];
const opts = <V extends string>(...v: V[]) => v.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }));
const STYLES: { id: SurfaceStyle; label: string }[] = [{ id: 'auto', label: 'Scored' }, ...opts<SurfaceStyle>('glass', 'solid', 'opaque', 'translucent', 'minimal')];

/** Each style is shown as a real card, so you pick by looking. */
function StylePicker({ value, base, onChange }: { value: SurfaceStyle; base: Surface; onChange: (v: SurfaceStyle) => void }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 14 }}>
      {STYLES.map((s) => {
        const on = s.id === value;
        return (
          <Press key={s.id} onPress={() => onChange(s.id)} style={{ width: '31.5%' }} accessibilityState={{ selected: on }}>
            <View style={{ padding: 3, borderRadius: 21, borderWidth: 2, borderColor: on ? theme.accentSoft : 'transparent' }}>
              <Glass preview={{ ...base, style: s.id }} radius={16} contentStyle={{ height: 74, padding: 10, justifyContent: 'flex-end', gap: 6 }}>
                <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' }} />
                <View style={{ height: 6, width: '45%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.28)' }} />
              </Glass>
            </View>
            <T k="caption" style={{ textAlign: 'center', marginTop: 5, color: on ? '#fff' : colors.inkDim }}>{s.label}</T>
          </Press>
        );
      })}
    </View>
  );
}

function CardStyles() {
  const theme = useTheme();
  const [scope, setScope] = useState<'all' | CardKind>('all');
  const global = useStore((s) => s.surface);
  const overrides = useStore((s) => s.overrides);
  const own = scope === 'all' ? undefined : overrides[scope];
  const sf = resolveSurface(global, own);

  // "All cards" edits the defaults only, so individual choices survive.
  const set = (p: Partial<Surface>) =>
    scope === 'all' ? patch({ surface: { ...global, ...p } }) : patch({ overrides: { ...overrides, [scope]: { ...own, ...p } } });
  const reset = () => {
    if (scope === 'all') return patch({ surface: SURFACE });
    const next = { ...overrides };
    delete next[scope];
    patch({ overrides: next });
  };

  return (
    <View>
      <Chips<'all' | CardKind> items={[{ id: 'all', label: 'All cards' }, ...CARD_KINDS]} value={scope} onChange={setScope} />
      <StylePicker value={sf.style} base={sf} onChange={(style) => set({ style })} />
      <Group title="Shape and depth">
        {sf.style === 'glass' || sf.style === 'translucent' ? (
          <Segmented label={sf.style === 'glass' ? 'Glass strength' : 'Opacity'} items={opts('low', 'medium', 'high')} value={sf.strength} onChange={(strength) => set({ strength })} />
        ) : null}
        {sf.style === 'glass' ? <Segmented label="Blur" items={opts('light', 'strong')} value={sf.blur} onChange={(blur) => set({ blur })} /> : null}
        <Segmented label="Corners" items={opts('sharp', 'default', 'round')} value={sf.corners} onChange={(corners) => set({ corners })} />
        <Segmented label="Border" items={[{ id: 'auto', label: 'Scored' }, ...opts('thin', 'thick', 'none')]} value={sf.border} onChange={(border) => set({ border })} />
        <Segmented label="Shadow" items={opts('none', 'soft', 'deep')} value={sf.shadow} onChange={(shadow) => set({ shadow })} />
        <View style={{ gap: 10 }}>
          <T k="headline">Surface colour</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {COLORS.map((c) => (
              <Press key={c ?? 'theme'} onPress={() => set({ color: c })} accessibilityLabel={c ? `Colour ${c}` : 'Theme colour'}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c ?? theme.accent, borderWidth: sf.color === c ? 2.5 : 0.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                  {c === null ? <T k="micro" style={{ color: '#fff' }}>A</T> : null}
                </View>
              </Press>
            ))}
          </View>
        </View>
      </Group>
      <View style={{ marginTop: 16, alignItems: 'center' }}>
        <Button quiet label={scope === 'all' ? 'Reset to default' : 'Use the All cards style'} onPress={reset} />
      </View>
    </View>
  );
}

function MotionSettings() {
  const m = useStore((s) => s.motion);
  const set = (p: Partial<Motion>) => patch({ motion: { ...m, ...p } });
  return (
    <>
      <Group title="Movement">
        <Segmented label="Reduce motion" items={[{ id: 'system', label: 'Follow phone' }, ...opts('on', 'off')]} value={m.reduce} onChange={(reduce) => set({ reduce })} />
        <Segmented label="Speed" items={opts('fast', 'normal', 'slow')} value={m.speed} onChange={(speed) => set({ speed })} />
        <Segmented label="Page transitions" items={opts('slide', 'fade', 'none')} value={m.transition} onChange={(transition) => set({ transition })} />
      </Group>
      <Group title="Details">
        <ToggleRow title="Press effect" detail="Buttons shrink slightly when touched" value={m.press} onChange={(press) => set({ press })} />
        <ToggleRow title="Card entrance" detail="Cards slide in as a page opens" value={m.entrance} onChange={(entrance) => set({ entrance })} />
      </Group>
    </>
  );
}

function Performance() {
  const full = useStore((s) => s.fullGlass);
  const anim = useStore((s) => s.anim);
  const m = useStore((s) => s.motion);
  return (
    <>
      <Group title="Effects" note="Glass on every card and a moving background cost the most on slower phones.">
        <ToggleRow title="Liquid glass on every card" detail="Richer, but scrolls slower" value={full} onChange={(v) => patch({ fullGlass: v })} />
        <ToggleRow title="Moving background" value={anim !== 'still'} onChange={(v) => patch({ anim: v ? 'drift' : 'still' })} />
        <ToggleRow title="Card entrance" value={m.entrance} onChange={(entrance) => patch({ motion: { ...m, entrance } })} />
      </Group>
      <View style={{ marginTop: 16, alignItems: 'center' }}>
        <Button label="Use the Performance preset" onPress={() => patch(BUILT_IN.find((p) => p.id === 'performance')!.look)} />
      </View>
    </>
  );
}

function Data() {
  const saved = useStore((s) => s.apiKey);
  const [key, setKey] = useState(saved);
  const [msg, setMsg] = useState('');
  return (
    <>
      <Group title="API-Sports key" note="Optional. Everything currently runs on free ESPN data.">
        <View style={{ gap: 10 }}>
          <TextInput value={key} onChangeText={setKey} placeholder="Paste key" placeholderTextColor={colors.inkFaint} autoCapitalize="none" autoCorrect={false} secureTextEntry style={input} />
          <Button label="Save key" onPress={() => { patch({ apiKey: key.trim() }); setMsg('Key saved'); }} />
          <Button quiet label="Requests left today" onPress={async () => setMsg(`${(await requestsRemaining()) ?? 'Unknown'} requests left`)} />
        </View>
      </Group>
      <Group title="Saved pages">
        <Button quiet label="Clear cache" onPress={async () => { await clearApiCache(); await clearEspnCache(); setMsg('Cache cleared'); }} />
      </Group>
      {msg ? <T k="caption" style={{ textAlign: 'center', marginTop: 14 }}>{msg}</T> : null}
    </>
  );
}

function Presets() {
  const presets = useStore((s) => s.presets);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const current = presets.find((p) => p.id === selected);
  const add = (p: Omit<UserPreset, 'id'>) => patch({ presets: [...getState().presets, { ...p, id: `p${Date.now()}` }] });
  const update = (next: Partial<UserPreset>) => patch({ presets: presets.map((p) => (p.id === selected ? { ...p, ...next } : p)) });

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BUILT_IN.map((p) => <Button key={p.id} label={p.name} onPress={() => { setSelected(null); patch(p.look); }} />)}
        {presets.map((p) => <Button key={p.id} label={p.id === selected ? `• ${p.name}` : p.name} onPress={() => { setSelected(p.id); setName(p.name); patch(p.look); }} />)}
      </View>
      <TextInput value={name} onChangeText={setName} placeholder="Preset name" placeholderTextColor={colors.inkFaint} maxLength={30} style={[input, { marginTop: 22 }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        <Button label="Save as new" onPress={() => add({ name: name.trim() || `My preset ${presets.length + 1}`, look: lookOf(getState()) })} />
        {current ? (
          <>
            <Button label="Overwrite" onPress={() => update({ look: lookOf(getState()) })} />
            <Button label="Rename" onPress={() => name.trim() && update({ name: name.trim() })} />
            <Button label="Duplicate" onPress={() => add({ name: `${current.name} copy`, look: current.look })} />
            <Button label="Delete" onPress={() => { patch({ presets: presets.filter((p) => p.id !== selected) }); setSelected(null); }} />
          </>
        ) : null}
      </View>
    </View>
  );
}

function BackupReset() {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const restore = () => {
    try {
      const next = readBackup(text.trim());
      Alert.alert('Restore backup?', 'This replaces your current settings and follows.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', onPress: () => { patch(next); setText(''); setMsg('Backup restored'); } },
      ]);
    } catch (e: any) {
      setMsg(e.message);
    }
  };
  return (
    <View style={{ marginTop: 22 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Share backup" onPress={() => Share.share({ message: makeBackup(getState()) }).catch(() => setMsg('Could not share'))} />
        <Button
          label="Reset appearance"
          onPress={() => Alert.alert('Reset appearance?', 'Card styles, motion and Home layout go back to default. Saved presets and follows stay.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reset', style: 'destructive', onPress: () => patch(DEFAULT_LOOK) },
          ])}
        />
      </View>
      <TextInput value={text} onChangeText={setText} placeholder="Paste a backup here" placeholderTextColor={colors.inkFaint} multiline autoCorrect={false} autoCapitalize="none" style={[input, { marginTop: 12, maxHeight: 110 }]} />
      {text.trim() ? <View style={{ flexDirection: 'row', marginTop: 10 }}><Button label="Restore" onPress={restore} /></View> : null}
      {msg ? <T k="caption" style={{ marginTop: 10 }}>{msg}</T> : null}
    </View>
  );
}

const PAGES: Record<string, { title: string; Body: () => React.ReactNode }> = {
  theme: { title: 'Colours', Body: () => <Glass variant="frost" radius={24} contentStyle={{ padding: 16 }}><ThemeEditor /></Glass> },
  cards: { title: 'Cards and glass', Body: CardStyles },
  presets: { title: 'Presets', Body: Presets },
  motion: { title: 'Motion', Body: MotionSettings },
  performance: { title: 'Performance', Body: Performance },
  data: { title: 'Data and cache', Body: Data },
  backup: { title: 'Backup and reset', Body: BackupReset },
};

export default function CustomizePage() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const page = PAGES[section] ?? PAGES.cards;
  return (
    <Screen title={page.title} back>
      <page.Body />
    </Screen>
  );
}
