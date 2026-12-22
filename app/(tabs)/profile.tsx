import React, { useState } from 'react';
import { Linking, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Download, KeyRound, Star } from 'lucide-react-native';
import Constants from 'expo-constants';
import { clearApiCache, requestsRemaining } from '@/data/apisports';
import { clearEspnCache } from '@/data/espnStats';
import { patch, useStore } from '@/state/store';
import { PALETTES } from '@/theme/palettes';
import { checkFollowed } from '@/services/alerts';
import { checkForUpdate, currentBuild, installUpdate, UpdateInfo, REPO } from '@/services/updater';
import { Screen, Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors, font } from '@/theme/tokens';

function Btn({ label, onPress, Icon }: { label: string; onPress: () => void; Icon?: any }) {
  return (
    <Press onPress={onPress}>
      <Glass variant="flat" radius={20} tint="rgba(139,92,246,0.38)" contentStyle={{ paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
        {Icon && <Icon size={16} color="#fff" />}
        <T k="caption" style={{ color: '#fff' }}>{label}</T>
      </Glass>
    </Press>
  );
}

export default function Profile() {
  const r = useRouter();
  const s = useStore((x) => x);
  const [key, setKey] = useState(s.apiKey);
  const [msg, setMsg] = useState('');
  const [upd, setUpd] = useState<UpdateInfo | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const unread = s.notices.filter((n) => !n.read).length;

  const toggle = (k: keyof typeof s.alerts) => patch({ alerts: { ...s.alerts, [k]: !s.alerts[k] } });

  return (
    <Screen title={s.name || 'Profile'} subtitle="Scored" tabs>
      <Section title="Appearance">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 16 }}>
          <T k="caption">Background colours</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {PALETTES.map((p) => {
              const on = s.palette === p.id;
              return (
                <Press key={p.id} onPress={() => patch({ palette: p.id })} style={{ width: '30%' }}>
                  <View style={{ borderRadius: 18, borderWidth: on ? 2 : 0.5, borderColor: on ? '#fff' : 'rgba(255,255,255,0.25)', overflow: 'hidden', backgroundColor: p.base }}>
                    <View style={{ height: 54, flexDirection: 'row' }}>
                      {p.orbs.slice(0, 3).map((c) => <View key={c} style={{ flex: 1, backgroundColor: c, opacity: 0.85 }} />)}
                    </View>
                    <T k="caption" style={{ textAlign: 'center', paddingVertical: 6, color: on ? '#fff' : colors.inkDim }}>{p.name}</T>
                  </View>
                </Press>
              );
            })}
          </View>
          <T k="caption">Brightness</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['soft', 'normal', 'vivid'] as const).map((v) => (
              <View key={v} style={{ flex: 1 }}><Btn label={v[0].toUpperCase() + v.slice(1)} onPress={() => patch({ vividness: v })} /></View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T k="headline" style={{ flex: 1 }}>Animated background</T>
            <Switch value={s.motion} onValueChange={(v) => patch({ motion: v })} trackColor={{ true: colors.violet, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
          </View>
        </Glass>
      </Section>

      <Section title="Following">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 14 }}>
          {s.favTeams.length === 0 && s.favPlayers.length === 0 ? (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Star size={18} color={colors.inkDim} />
              <T k="body" style={{ flex: 1 }}>Open a team or player and tap Follow. They appear here and drive your alerts.</T>
            </View>
          ) : (
            <>
              {s.favTeams.map((t) => (
                <Press key={String(t.id)} onPress={() => r.push({ pathname: '/team/[id]', params: { id: String(t.id), league: t.league ?? 'eng.1' } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Img uri={t.logo} size={28} label={t.name} />
                    <T k="headline">{t.name}</T>
                  </View>
                </Press>
              ))}
              {s.favPlayers.map((p) => (
                <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: { id: String(p.id) } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Img uri={p.photo} size={28} round label={p.name} fit="cover" />
                    <T k="headline">{p.name}</T>
                  </View>
                </Press>
              ))}
            </>
          )}
        </Glass>
      </Section>

      <Section title={`Notifications${unread ? ` · ${unread} new` : ''}`} right={s.notices.length ? <Press onPress={() => patch({ notices: s.notices.map((n) => ({ ...n, read: true })) })}><T k="caption" style={{ color: colors.violetSoft }}>Mark read</T></Press> : undefined}>
        <Glass variant="frost" radius={26}>
          {s.notices.length === 0 ? (
            <View style={{ padding: 18, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Bell size={18} color={colors.inkDim} />
              <T k="body" style={{ flex: 1 }}>No alerts yet.</T>
            </View>
          ) : (
            s.notices.slice(0, 8).map((n, i) => (
              <View key={n.id} style={{ padding: 14, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                <T k="caption" style={{ color: n.read ? colors.inkDim : colors.violetSoft }}>{n.title} · {new Date(n.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
                <T k="headline" style={{ marginTop: 2 }}>{n.body}</T>
              </View>
            ))
          )}
        </Glass>
        <Glass variant="frost" radius={26} style={{ marginTop: 12 }} contentStyle={{ padding: 6 }}>
          {([['goals', 'Goals'], ['kickoff', 'Kick-off'], ['final', 'Full time'], ['updates', 'App updates']] as const).map(([k, label]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12 }}>
              <T k="headline" style={{ flex: 1 }}>{label}</T>
              <Switch value={s.alerts[k]} onValueChange={() => toggle(k)} trackColor={{ true: colors.violet, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
            </View>
          ))}
        </Glass>
        <View style={{ marginTop: 12 }}>
          <Btn label="Check followed teams now" Icon={Bell} onPress={async () => setMsg(`${await checkFollowed().catch(() => 0)} new alert(s)`)} />
        </View>
      </Section>

      <Section title="Data">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <KeyRound size={16} color={colors.inkDim} />
            <T k="caption">Optional API-Sports key. Everything currently runs on free ESPN data, so no key is needed.</T>
          </View>
          <TextInput value={key} onChangeText={setKey} placeholder="Paste key" placeholderTextColor={colors.inkFaint} autoCapitalize="none" autoCorrect={false} secureTextEntry style={{ color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.07)' }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Btn label="Save key" onPress={() => { patch({ apiKey: key.trim() }); setMsg('Key saved'); }} /></View>
            <View style={{ flex: 1 }}><Btn label="Clear cache" onPress={async () => { await clearApiCache(); await clearEspnCache(); setMsg('Cache cleared'); }} /></View>
          </View>
          <Btn label="Requests left today" onPress={async () => setMsg(`${(await requestsRemaining()) ?? 'unknown'} requests left`)} />
        </Glass>
      </Section>

      <Section title="About">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 12 }}>
          <T k="body">Scored {Constants.expoConfig?.version} · build {currentBuild()}</T>
          {upd ? (
            <Btn label={progress != null ? `Downloading ${Math.round(progress * 100)}%` : `Install ${upd.tag}`} Icon={Download} onPress={() => installUpdate(upd, setProgress).catch((e) => setMsg(e.message))} />
          ) : (
            <Btn label="Check for updates" Icon={Download} onPress={async () => {
              try {
                const u = await checkForUpdate();
                setUpd(u);
                setMsg(u ? `Update ${u.tag} available` : 'You are up to date');
              } catch (e: any) {
                setMsg(e?.message ?? 'Could not check');
              }
            }} />
          )}
          <Press onPress={() => Linking.openURL(`https://github.com/${REPO}`)}><T k="caption" style={{ color: colors.violetSoft }}>github.com/{REPO}</T></Press>
        </Glass>
      </Section>
      {msg ? <T k="caption" style={{ textAlign: 'center', marginTop: 16 }}>{msg}</T> : null}
    </Screen>
  );
}
