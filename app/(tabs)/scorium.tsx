import React, { useCallback, useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronRight, Infinity as Endless, Timer, Users } from 'lucide-react-native';
import { daily, draw, packQuestions, PACKS, pool, rushPool, type Level, type Question } from '@/data/scorium';
import type { Streak } from '@/data/predict';
import { readJson, writeJson } from '@/data/storage';
import { DUEL_SHOTS, PACK_SHOTS, readCareer, SECONDS, setRound, SHOTS, sum, today, type Career, type Mode, type Turn } from '@/state/round';
import { colors, line, scheme } from '@/theme/tokens';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { SettingsRow } from '@/ui/SettingsRow';
import { Tabs } from '@/ui/Tabs';
import { T } from '@/ui/Text';

const SEEN = 'scoriu:seen';
const PREFS = 'scorium:prefs';
type Prefs = { level: Level; football: boolean; timed: boolean };
type Saved = { date: string; turns: Turn[] };
const STADIUM = require('../../assets/kick/stadium.jpg');
const dailyKey = (p: Prefs) => `scorium:day:${p.level}${p.football ? ':football' : ''}`;

export default function Scorium() {
  const r = useRouter();
  const { width } = useWindowDimensions();
  const [prefs, setPrefs] = useState<Prefs>({ level: 'normal', football: true, timed: true });
  const [saved, setSaved] = useState<Saved | null>(null);
  const [streak, setStreak] = useState<Streak | null>(null);
  const [career, setCareer] = useState<Career | null>(null);

  const load = useCallback((p: Prefs) => {
    void readJson<Saved>(dailyKey(p)).then((v) => setSaved(v?.date === today() ? v : null));
  }, []);
  // results change while the pitch is open, so they are read again on the way back
  useFocusEffect(useCallback(() => {
    void readJson<Prefs>(PREFS).then((v) => { const p = { level: 'normal' as const, football: true, timed: true, ...(v ?? {}) }; setPrefs(p); load(p); });
    void readJson<Streak>('scorium:streak').then(setStreak);
    void readCareer().then(setCareer);
  }, [load]));
  const set = (change: Partial<Prefs>) => {
    const p = { ...prefs, ...change };
    setPrefs(p);
    load(p);
    void writeJson(PREFS, p);
  };

  const name = prefs.level === 'niche' ? 'Niche' : 'Normal';
  const start = (mode: Mode, title: string, questions: Question[], timed: boolean, turns: Turn[] = [], saveAs?: string) => {
    if (!questions.length) return;
    setRound({ mode, level: prefs.level, title, questions, timed, turns, saveAs, date: today() });
    r.push('/play' as never);
  };
  const playDaily = () => {
    const from = daily(`${today()}${prefs.level}`, SHOTS, pool(prefs.level, prefs.football));
    start('daily', `${name} daily`, from, true, saved?.turns ?? [], dailyKey(prefs));
  };
  const fresh = async (mode: Mode, title: string, from: Question[], n: number, timed = true) => {
    const seen = new Set((await readJson<string[]>(SEEN)) ?? []);
    const questions = draw(n, seen, from);
    void writeJson(SEEN, [...[...seen].slice(-3000), ...questions.map((q) => q.id!)]); // avoids repeats without growing for ever
    start(mode, title, questions, timed);
  };

  const played = saved?.turns.length ?? 0;
  const finished = played >= SHOTS;
  const running = streak && (streak.last === today() || Date.parse(today()) - Date.parse(streak.last) <= 86400000) ? streak.n : 0;
  const w = width - 36;
  const modes = [
    { Icon: Endless, label: 'Unlimited', about: `${SHOTS} new questions`, go: () => void fresh('unlimited', 'Unlimited', pool(prefs.level, prefs.football), SHOTS, prefs.timed) },
    { Icon: Timer, label: 'Rush', about: 'One question, 60 seconds', go: () => void fresh('rush', 'Rush', rushPool(prefs.level, prefs.football), 1) },
    { Icon: Users, label: 'Duel', about: `Two players, ${DUEL_SHOTS} shots each`, go: () => void fresh('duel', 'Duel', pool(prefs.level, prefs.football), DUEL_SHOTS * 2, prefs.timed) },
  ];

  return (
    <Screen tabs title="Scorium" subtitle="The rarer your answer, the better the goal">
      <Tabs<Level> items={[{ id: 'normal', label: 'Normal' }, { id: 'niche', label: 'Niche' }]} value={prefs.level} onChange={(level) => set({ level })} />
      <T k="caption" style={{ marginTop: 10, marginBottom: 14 }}>{prefs.level === 'normal' ? 'Big names, famous clubs and major trophies.' : 'Old tournaments, forgotten squads and deep cuts.'}</T>

      <Enter i={1}>
        <Press onPress={playDaily} scale={0.985} accessibilityLabel="Play the daily">
          <View style={{ height: 308, borderRadius: 20, overflow: 'hidden', backgroundColor: '#04060E' }}>
            <Image source={STADIUM} fadeDuration={0} style={{ position: 'absolute', width: w, height: (w / 340) * 760, top: -(w / 340) * 214 }} />
            <LinearGradient colors={['rgba(4,6,14,0.1)', 'rgba(4,6,14,0.25)', 'rgba(4,6,14,0.94)']} locations={[0, 0.4, 0.92]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            <View style={{ flex: 1, justifyContent: 'flex-end', padding: 18, gap: 12 }}>
              <View style={{ gap: 3 }}>
                <T k="title" style={{ color: '#FFFFFF', fontSize: 26, lineHeight: 30 }}>{"Today's seven"}</T>
                <T k="body" style={{ color: 'rgba(255,255,255,0.78)' }}>
                  {finished ? `You scored ${sum(saved!.turns)}. New questions tomorrow.` : played ? `${sum(saved!.turns)} points after ${played} of ${SHOTS}` : `Same questions for everyone, ${SECONDS} seconds each`}
                </T>
              </View>
              <View style={{ height: 50, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <T k="headline" style={{ color: '#0A0D18' }}>{finished ? 'See your result' : played ? 'Carry on' : 'Play'}</T>
              </View>
            </View>
          </View>
        </Press>
      </Enter>

      {career?.games ? (
        <View style={{ flexDirection: 'row', marginTop: 20 }}>
          {([['Streak', running], ['Best game', career.best], ['Goals', career.goals], ['Top bins', career.bins]] as const).map(([label, value], i) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: line(0.1) }}>
              <T k="num" style={{ fontSize: 22, lineHeight: 27 }}>{value}</T>
              <T k="caption" style={{ fontSize: 11 }}>{label}</T>
            </View>
          ))}
        </View>
      ) : null}

      <Section title="More ways to play">
        <Glass variant="frost" radius={22}>
          {modes.map(({ Icon, label, about, go }, i) => (
            <Press key={label} onPress={go} scale={0.99}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.1) }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: line(scheme === 'light' ? 0.06 : 0.1) }}><Icon size={20} color={colors.ink} /></View>
                <View style={{ flex: 1 }}>
                  <T k="headline">{label}</T>
                  <T k="caption">{about}{label === 'Rush' && career?.rush ? `. Your best is ${career.rush}` : ''}</T>
                </View>
                <ChevronRight size={18} color={colors.inkFaint} />
              </View>
            </Press>
          ))}
        </Glass>
      </Section>

      <Section title="Packs">
        <Glass variant="frost" radius={22}>
          {PACKS.filter((p) => !prefs.football || !['basketball', 'f1', 'motogp', 'tennis'].includes(p.id)).map((p, i) => (
            <Press key={p.id} onPress={() => void fresh('pack', p.label, packQuestions(p.id), PACK_SHOTS, prefs.timed)} scale={0.99}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.1) }}>
                <T k="headline" style={{ flex: 1, fontSize: 15 }}>{p.label}</T>
                <T k="caption" style={{ marginRight: 8 }}>{PACK_SHOTS} shots</T>
                <ChevronRight size={18} color={colors.inkFaint} />
              </View>
            </Press>
          ))}
        </Glass>
      </Section>

      <Section title="Options">
        <Glass variant="frost" radius={22}>
          <SettingsRow label="Football questions only" value={prefs.football} onValue={(football) => set({ football })} />
          <SettingsRow label="Clock in Unlimited, Duel and packs" value={prefs.timed} onValue={(timed) => set({ timed })} />
        </Glass>
      </Section>
      <T k="caption" style={{ marginTop: 16 }}>{"Points are Scored's own estimate of how rare an answer is, not a count of what other players said."}</T>
    </Screen>
  );
}
