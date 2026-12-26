import React, { useState } from 'react';
import { Alert, Share, TextInput, View } from 'react-native';
import { useKept } from '@/state/useKept';
import { patch, getState, useStore } from '@/state/store';
import { BUILT_IN, DEFAULT_LOOK, UserPreset, lookOf, makeBackup, readBackup } from '@/state/presets';
import { Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors, font, line } from '@/theme/tokens';

export function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button">
      <Glass variant="flat" radius={999} tint="accent" contentStyle={{ paddingHorizontal: 14, paddingVertical: 9 }}>
        <T k="caption" style={{ color: '#fff' }}>{label}</T>
      </Glass>
    </Press>
  );
}

const inputStyle = () => ({ color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: line(0.07) }) as const;

export function Presets() {
  const presets = useStore((s) => s.presets);
  const [name, setName] = useKept('preset.name', '');
  const [selected, setSelected] = useKept<string | null>('preset.selected', null);
  const current = presets.find((p) => p.id === selected);
  const add = (p: Omit<UserPreset, 'id'>) => patch({ presets: [...getState().presets, { ...p, id: `p${Date.now()}` }] });
  const update = (next: Partial<UserPreset>) => patch({ presets: presets.map((p) => (p.id === selected ? { ...p, ...next } : p)) });

  return (
    <View>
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
    </View>
  );
}

export function BackupReset() {
  const [text, setText] = useState('');
  const [msg, setMsg] = useKept('backup.msg', '');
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

