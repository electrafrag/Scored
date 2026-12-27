import React, { useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Bell, Download, ExternalLink, LayoutDashboard, RefreshCw, Trash2 } from 'lucide-react-native';
import { clearApiCache, requestsRemaining } from '@/data/apisports';
import { clearEspnCache } from '@/data/espnStats';
import { checkFollowed } from '@/services/alerts';
import { checkForUpdate, currentBuild, installUpdate, REPO, UpdateInfo } from '@/services/updater';
import { Festive, festiveMode, patch, setChristmas, useStore } from '@/state/store';
import { LANGS } from '@/i18n';
import { MUSIC_BAR_SUPPORTED, audio } from '@/ui/MusicBar';
import { useMotion } from '@/state/useMotion';
import { colors, font, line } from '@/theme/tokens';
import { AnimationStudio } from '@/ui/AnimationStudio';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Screen, Section } from '@/ui/Screen';
import { Group, SettingsRow } from '@/ui/SettingsRow';
import { BackupReset, Presets } from '@/ui/SettingsSections';
import { CardStyles } from '@/ui/CardStudio';
import { T } from '@/ui/Text';
import { ThemeEditor } from '@/ui/ThemeEditor';

function MusicBar() {
  const on = useStore((s) => s.musicBar);
  const cover = useStore((s) => s.coverTint);
  const [msg, setMsg] = useState('');
  const [access, setAccess] = useState(true);
  // checked again on the way back from the phone's settings
  useEffect(() => {
    const check = () => void audio!.hasCoverAccess().then(setAccess);
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, []);
  const toggle = async (v: boolean) => {
    setMsg('');
    if (v && (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)) !== PermissionsAndroid.RESULTS.GRANTED) {
      return setMsg('Permission was not given. You can allow it for Scored in your phone settings.');
    }
    patch({ musicBar: v });
  };
  const toggleCover = async (v: boolean) => {
    patch({ coverTint: v });
    if (v && !(await audio!.hasCoverAccess())) audio!.openCoverAccess();
  };
  return (
    <Section title="Music">
      <Group>
        <SettingsRow label="Liquid bar" detail="The top of the bar flows with what your phone is playing" value={on} onValue={(v) => void toggle(v)} />
        <SettingsRow label="Song cover colour" detail={cover && !access ? 'Waiting for notification access' : 'The bar takes the colour of the cover'} value={cover} onValue={(v) => void toggleCover(v)} />
        {cover && !access ? <SettingsRow label="Open notification access" onPress={() => audio!.openCoverAccess()} /> : null}
        {cover && !access ? <SettingsRow label="Greyed out? Open app info" detail="Tap the three dots, then Allow restricted settings" onPress={() => void Linking.openSettings()} /> : null}
      </Group>
      <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>The liquid reads your phone's sound output, so it works with earbuds; Android calls this the microphone permission, but the microphone is not used. The cover colour needs notification access, which is how Android shares the current song. Scored does not read your notifications, and nothing leaves your phone.</T>
      {msg ? <T k="caption" style={{ marginTop: 8, marginHorizontal: 4, color: colors.warn }}>{msg}</T> : null}
    </Section>
  );
}

function Appearance() {
  const appearance = useStore((s) => s.appearance);
  const glass = useStore((s) => s.glass);
  const festive = useStore(festiveMode);
  return (
    <>
      {MUSIC_BAR_SUPPORTED ? <MusicBar /> : null}
      <Section title="Christmas">
        <Chips<Festive> items={[{ id: 'off', label: 'Off' }, { id: 'snow', label: 'Snow' }, { id: 'santa', label: 'Santa' }]} value={festive} onChange={setChristmas} />
        <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>Snow is red and green with falling snow. Santa adds his sleigh flying across a night sky. Off brings your own look back.</T>
      </Section>
      <Section title="Theme">
        <Chips<'dark' | 'light' | 'system'> items={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'Follow phone' }]} value={appearance} onChange={(v) => patch({ appearance: v })} />
      </Section>
      <Section title="Background">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 14 }}>
          <ThemeEditor />
        </Glass>
      </Section>
      <Section title="Liquid glass">
        <Chips<'bar' | 'cards' | 'all' | 'off'> items={[{ id: 'bar', label: 'Bar only' }, { id: 'cards', label: 'Main cards' }, { id: 'all', label: 'Everywhere' }, { id: 'off', label: 'Off' }]} value={glass} onChange={(v) => patch({ glass: v })} />
        <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>Bar only is the lightest choice.</T>
      </Section>
    </>
  );
}

function Layouts() {
  const r = useRouter();
  const open = (screen: string) => r.push({ pathname: '/home-editor', params: { screen } });
  return (
    <Group>
      <SettingsRow Icon={LayoutDashboard} label="Home" detail="Sections, headlines and live card size" onPress={() => open('home')} />
      <SettingsRow Icon={LayoutDashboard} label="Team page" detail="Reorder or hide cards" onPress={() => open('team')} />
      <SettingsRow Icon={LayoutDashboard} label="Match summary" detail="Reorder or hide sections" onPress={() => open('match')} />
    </Group>
  );
}

function Notifications() {
  const alerts = useStore((s) => s.alerts);
  const [msg, setMsg] = useState('');
  return (
    <>
      <Group>
        {([['goals', 'Goals'], ['kickoff', 'Kick-off'], ['final', 'Full time'], ['updates', 'App updates']] as const).map(([k, label]) => (
          <SettingsRow key={k} label={label} value={alerts[k]} onValue={(v) => patch({ alerts: { ...alerts, [k]: v } })} />
        ))}
      </Group>
      <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>Alerts cover the teams you follow. Your phone decides how often background checks run, so an alert can arrive late.</T>
      <Section title="Check now">
        <Group>
          <SettingsRow Icon={Bell} label="Check followed teams" detail={msg || undefined} onPress={async () => setMsg(await checkFollowed().then((n) => (n ? `${n} new` : 'Nothing new'), () => 'Could not check'))} />
        </Group>
      </Section>
    </>
  );
}

function Data() {
  const apiKey = useStore((s) => s.apiKey);
  const [key, setKey] = useState(apiKey);
  const [msg, setMsg] = useState('');
  return (
    <>
      <Group>
        <SettingsRow Icon={Trash2} label="Clear saved data" detail="Removes cached scores and tables. Follows and settings stay." onPress={async () => { await clearApiCache(); await clearEspnCache(); setMsg('Saved data cleared'); }} />
      </Group>
      <Section title="API-Sports key (optional)">
        <TextInput value={key} onChangeText={setKey} placeholder="Paste key" placeholderTextColor={colors.inkFaint} autoCapitalize="none" autoCorrect={false} secureTextEntry style={{ color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: line(0.07), marginBottom: 10 }} />
        <Group>
          <SettingsRow label="Save key" detail="Scores work without one" onPress={() => { patch({ apiKey: key.trim() }); setMsg('Key saved'); }} />
          <SettingsRow label="Requests left today" onPress={async () => setMsg(`${(await requestsRemaining().catch(() => null)) ?? 'Unknown'} requests left`)} />
        </Group>
      </Section>
      {msg ? <T k="caption" style={{ textAlign: 'center', marginTop: 14 }}>{msg}</T> : null}
      <BackupReset />
    </>
  );
}

function About() {
  const [upd, setUpd] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState('');
  const check = async () => {
    setStatus('Checking');
    try {
      const u = await checkForUpdate();
      setUpd(u);
      setStatus(u ? `${u.tag} is available` : 'You are up to date');
    } catch (e: any) {
      setStatus(e?.message ?? 'Could not check');
    }
  };
  const install = (u: UpdateInfo) => installUpdate(u, (p) => setStatus(`Downloading ${Math.round(p * 100)}%`)).catch((e) => setStatus(e.message));
  const sources: [string, string][] = [
    ['Scores, tables, teams and news', 'ESPN'],
    ['EuroLeague', 'euroleague.net'],
    ['Formula 1', 'Jolpica'],
    ['MotoGP', 'motogp.com'],
    ['Biographies and photos', 'ESPN, Wikipedia and Wikimedia Commons'],
    ['Market values', 'An open copy of Transfermarkt data'],
  ];
  return (
    <>
      <View style={{ alignItems: 'center', paddingVertical: 14 }}>
        <T k="display">Scored</T>
        <T k="caption">Version {Constants.expoConfig?.version}, build {currentBuild()}</T>
      </View>
      <Group>
        <SettingsRow Icon={RefreshCw} label="Check for updates" detail={status || undefined} onPress={check} />
        {upd ? <SettingsRow Icon={Download} label={`Install ${upd.tag}`} onPress={() => install(upd)} /> : null}
        <SettingsRow Icon={ExternalLink} label="Releases on GitHub" onPress={() => Linking.openURL(`https://github.com/${REPO}/releases`)} />
      </Group>
      <Section title="Where the data comes from">
        <Group>
          {sources.map(([what, who]) => <SettingsRow key={what} label={what} detail={who} />)}
        </Group>
      </Section>
      <Section title="Privacy">
        <Glass variant="frost" radius={22} contentStyle={{ padding: 16, gap: 10 }}>
          <T k="body">Scored has no account and no analytics. Your name, follows and settings are stored on this phone.</T>
          <T k="body">To show scores and photos the app contacts the sources above and GitHub. Like any website, they can see your IP address.</T>
        </Glass>
      </Section>
    </>
  );
}

function Language() {
  const lang = useStore((s) => s.lang);
  return (
    <>
      <Group>
        {LANGS.map(([code, name]) => <SettingsRow key={code} label={name} detail={code === lang ? '✓' : undefined} onPress={() => patch({ lang: code })} />)}
      </Group>
      <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>Menus and main buttons are translated. Longer explanations, news, match data and Scorium questions stay in English.</T>
    </>
  );
}

const SECTIONS: Record<string, [string, React.ComponentType]> = {
  language: ['Language', Language],
  appearance: ['Appearance', Appearance],
  cards: ['Card styles', CardStyles],
  motion: ['Animations', AnimationStudio],
  layout: ['Layouts', Layouts],
  presets: ['Presets', Presets],
  notifications: ['Notifications', Notifications],
  data: ['Data and backup', Data],
  about: ['About', About],
};

export default function SettingsSection() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const [title, Body] = SECTIONS[section] ?? SECTIONS.about;
  const { transition, scale } = useMotion();
  const [ready, setReady] = useState(transition === 'none');
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 320 * scale);
    return () => clearTimeout(t);
  }, [scale]);
  return (
    <Screen title={title} back>
      {ready ? <Body key={section} /> : null}
    </Screen>
  );
}
