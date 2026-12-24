import React, { useState } from 'react';
import { Alert, Share, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { patch, getState, useStore } from '@/state/store';
import { BUILT_IN, DEFAULT_LOOK, UserPreset, lookOf, makeBackup, readBackup } from '@/state/presets';
import { CARD_KINDS, CardKind, Motion, SURFACE, Surface, resolveSurface } from '@/theme/look';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors, font, line } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

const COLORS: (string | null)[] = [null, '#111118', '#1E293B', '#3B0764', '#0C4A6E', '#064E3B', '#7F1D1D'];
const opts = <V extends string>(...v: V[]) => v.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }));

function Field<V extends string>({ label, items, value, onChange }: { label: string; items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <T k="micro">{label}</T>
      <Chips<V> items={items} value={value} onChange={onChange} />
    </View>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button">
      <Glass variant="flat" radius={999} tint="accent" contentStyle={{ paddingHorizontal: 14, paddingVertical: 9 }}>
        <T k="caption" style={{ color: '#fff' }}>{label}</T>
      </Glass>
    </Press>
  );
}

const inputStyle = () => ({ color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: line(0.07) }) as const;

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
    <Section title="Card styles">
      <Chips<'all' | CardKind> items={[{ id: 'all', label: 'All cards' }, ...CARD_KINDS]} value={scope} onChange={setScope} />
      <Glass preview={sf} variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 20, gap: 4 }}>
        <T k="headline">Preview</T>
        <T k="caption">{scope === 'all' ? 'The default for every card' : own ? 'Has its own style' : 'Following All cards'}</T>
      </Glass>
      <View style={{ marginTop: 16, gap: 14 }}>
        <Field label="Style" items={[{ id: 'auto', label: 'Scored' }, ...opts('glass', 'solid', 'opaque', 'translucent', 'minimal')]} value={sf.style} onChange={(style) => set({ style })} />
        {sf.style === 'glass' || sf.style === 'translucent' ? (
          <Field label={sf.style === 'glass' ? 'Glass strength' : 'Opacity'} items={opts('low', 'medium', 'high')} value={sf.strength} onChange={(strength) => set({ strength })} />
        ) : null}
        {sf.style === 'glass' ? <Field label="Blur" items={opts('light', 'strong')} value={sf.blur} onChange={(blur) => set({ blur })} /> : null}
        <Field label="Corners" items={opts('sharp', 'default', 'round')} value={sf.corners} onChange={(corners) => set({ corners })} />
        <Field label="Border" items={[{ id: 'auto', label: 'Scored' }, ...opts('thin', 'thick', 'none')]} value={sf.border} onChange={(border) => set({ border })} />
        <Field label="Shadow" items={opts('none', 'soft', 'deep')} value={sf.shadow} onChange={(shadow) => set({ shadow })} />
        <Field label="Spacing inside cards" items={opts('compact', 'default', 'roomy')} value={sf.padding} onChange={(padding) => set({ padding })} />
        <Field label="Contrast" items={opts('normal', 'high')} value={sf.contrast} onChange={(contrast) => set({ contrast })} />
        <View style={{ gap: 6 }}>
          <T k="micro">Surface colour</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {COLORS.map((c) => (
              <Press key={c ?? 'theme'} onPress={() => set({ color: c })} accessibilityLabel={c ? `Colour ${c}` : 'Theme colour'}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c ?? theme.accent, borderWidth: sf.color === c ? 2.5 : 0.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                  {c === null ? <T k="micro" style={{ color: '#fff' }}>A</T> : null}
                </View>
              </Press>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Action label={scope === 'all' ? 'Reset defaults' : 'Follow All cards'} onPress={reset} />
        </View>
      </View>
    </Section>
  );
}

function MotionSettings() {
  const m = useStore((s) => s.motion);
  const set = (p: Partial<Motion>) => patch({ motion: { ...m, ...p } });
  const onOff = [{ id: 'on' as const, label: 'On' }, { id: 'off' as const, label: 'Off' }];
  return (
    <Section title="Motion">
      <View style={{ gap: 14 }}>
        <Field label="Reduce motion" items={[{ id: 'system', label: 'Follow phone' }, ...opts('on', 'off')]} value={m.reduce} onChange={(reduce) => set({ reduce })} />
        <Field label="Speed" items={opts('fast', 'normal', 'slow')} value={m.speed} onChange={(speed) => set({ speed })} />
        <Field label="Page transitions" items={opts('slide', 'fade', 'none')} value={m.transition} onChange={(transition) => set({ transition })} />
        <Field label="Button press effect" items={onOff} value={m.press ? 'on' : 'off'} onChange={(v) => set({ press: v === 'on' })} />
        <Field label="Card entrance" items={onOff} value={m.entrance ? 'on' : 'off'} onChange={(v) => set({ entrance: v === 'on' })} />
        <Field label="Swipe animation between tabs" items={onOff} value={m.tabs ? 'on' : 'off'} onChange={(v) => set({ tabs: v === 'on' })} />
        <Field label="Loading pulse" items={onOff} value={m.shimmer ? 'on' : 'off'} onChange={(v) => set({ shimmer: v === 'on' })} />
      </View>
    </Section>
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
    <Section title="Presets">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BUILT_IN.map((p) => <Action key={p.id} label={p.name} onPress={() => { setSelected(null); patch(p.look); }} />)}
        {presets.map((p) => <Action key={p.id} label={p.id === selected ? `• ${p.name}` : p.name} onPress={() => { setSelected(p.id); setName(p.name); patch(p.look); }} />)}
      </View>
      <TextInput value={name} onChangeText={setName} placeholder="Preset name" placeholderTextColor={colors.inkFaint} maxLength={30} style={[inputStyle(), { marginTop: 14 }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        <Action label="Save as new" onPress={() => add({ name: name.trim() || `My preset ${presets.length + 1}`, look: lookOf(getState()) })} />
        {current ? (
          <>
            <Action label="Overwrite" onPress={() => update({ look: lookOf(getState()) })} />
            <Action label="Rename" onPress={() => name.trim() && update({ name: name.trim() })} />
            <Action label="Duplicate" onPress={() => add({ name: `${current.name} copy`, look: current.look })} />
            <Action label="Delete" onPress={() => { patch({ presets: presets.filter((p) => p.id !== selected) }); setSelected(null); }} />
          </>
        ) : null}
      </View>
    </Section>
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
    <Section title="Backup and reset">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Action label="Share backup" onPress={() => Share.share({ message: makeBackup(getState()) }).catch(() => setMsg('Could not share'))} />
        <Action
          label="Reset appearance"
          onPress={() => Alert.alert('Reset appearance?', 'Card styles, motion and Home layout go back to default. Saved presets and follows stay.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reset', style: 'destructive', onPress: () => patch(DEFAULT_LOOK) },
          ])}
        />
      </View>
      <TextInput value={text} onChangeText={setText} placeholder="Paste a backup here" placeholderTextColor={colors.inkFaint} multiline autoCorrect={false} autoCapitalize="none" style={[inputStyle(), { marginTop: 12, maxHeight: 110 }]} />
      {text.trim() ? <View style={{ flexDirection: 'row', marginTop: 10 }}><Action label="Restore" onPress={restore} /></View> : null}
      {msg ? <T k="caption" style={{ marginTop: 10 }}>{msg}</T> : null}
    </Section>
  );
}

export default function Customize() {
  const r = useRouter();
  const appearance = useStore((s) => s.appearance);
  return (
    <Screen title="Customize" back>
      <View style={{ flexDirection: 'row' }}>
        <Action label="Edit Home layout" onPress={() => r.push('/home-editor' as never)} />
      </View>
      <Section title="Theme">
        <Chips<'dark' | 'light' | 'system'> items={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'Follow phone' }]} value={appearance} onChange={(v) => patch({ appearance: v })} />
      </Section>
      <CardStyles />
      <MotionSettings />
      <Presets />
      <BackupReset />
    </Screen>
  );
}
