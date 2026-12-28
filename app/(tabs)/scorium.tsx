import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Enter } from '@/ui/Enter';
import { LONG_SHOT_HIT } from '@/ui/LongShot';
import { Beat, CountUp, Pop } from '@/ui/Motion';
import { Animated, Easing, Keyboard, TextInput, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { PACKS, Question, daily, draw, judge, packQuestions, questions as allQuestions } from '@/data/scorium';
import { SPORTS } from '@/data/types';
import { readJson, writeJson } from '@/data/storage';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { FreeKick, Shot } from '@/ui/FreeKick';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { ShareCard } from '@/ui/ShareCard';
import { Streak, extend } from '@/data/predict';
import { T } from '@/ui/Text';

const SHOTS = 7;
const PACK_SHOTS = 10;
const PREVIEW = 3;
const SECONDS = 25;
const SEEN = 'scoriu:seen';
const STREAK = 'scorium:streak';
const DUEL_SHOTS = 5; // each
const DAILY = 'scorium:daily';
const BEST = 'scorium:best';
const GOLD = '#FFD54A';
const SCOPE = 'scorium:scope';
type Scope = 'all' | 'football';
let footballOnly: Question[] | null = null;
const football = () => (footballOnly ??= allQuestions().filter((q) => q.sport === 'football'));
// football keeps its own daily result and best score
const keyFor = (base: string, s: Scope) => (s === 'football' ? `${base}:football` : base);

type Turn = { id: string; points: number; answer: string | null };
type Game = { mode: 'daily' | 'unlimited' | 'pack' | 'duel'; scope: Scope; title: string; questions: Question[]; timed: boolean };
type Saved = { date: string; turns: Turn[] };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const sum = (turns: Turn[]) => turns.reduce((n, x) => n + x.points, 0);
const most = (questions: Question[]) => questions.reduce((n, q) => n + Math.max(...q.answers.map((a) => a.points)), 0);

function Button({ label, onPress, quiet }: { label: string; onPress: () => void; quiet?: boolean }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} style={{ backgroundColor: quiet ? line(0.1) : theme.accentFill, borderRadius: 999, paddingVertical: 14, alignItems: 'center' }}>
      <T k="headline" style={{ color: quiet ? colors.ink : '#fff', fontSize: 15 }}>{label}</T>
    </Press>
  );
}

/** Every accepted answer, rarest first. */
function Board({ question }: { question: Question }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {[...question.answers].sort((a, b) => b.points - a.points).map((a) => (
        <View key={a.name} style={{ width: '50%', flexDirection: 'row', gap: 8, paddingVertical: 4, paddingRight: 8 }}>
          <T k="headline" style={{ width: 28, fontSize: 13, color: a.points >= 90 ? GOLD : colors.ink }}>{a.points}</T>
          <T k="body" numberOfLines={2} style={{ flex: 1, fontSize: 13 }}>{a.name}</T>
        </View>
      ))}
    </View>
  );
}

/** The seconds left, draining smoothly. */
function TimeBar({ left }: { left: number }) {
  const v = useRef(new Animated.Value(left / SECONDS)).current;
  useEffect(() => {
    const a = Animated.timing(v, { toValue: Math.max(0, left - 1) / SECONDS, duration: 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [v, left]);
  return (
    <View style={{ height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: line(0.1) }}>
      <Animated.View style={{ height: 4, backgroundColor: left <= 8 ? colors.live : '#FFD54A', transformOrigin: 'left', transform: [{ scaleX: v }] }} />
    </View>
  );
}

export default function Scorium() {
  const theme = useTheme();
  const width = useWindowDimensions().width - 36;
  const focused = useIsFocused();
  const [game, setGame] = useState<Game | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [shot, setShot] = useState<Shot | null>(null);
  const [preview, setPreview] = useState(PREVIEW);
  const [left, setLeft] = useState(SECONDS);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [board, setBoard] = useState<number | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [best, setBest] = useState(0);
  const [untimed, setUntimed] = useState(false);
  const [scope, setScope] = useState<Scope>('all');
  const shots = useRef(0);
  const [streak, setStreak] = useState<Streak | null>(null);
  const [card, setCard] = useState(false);
  const pool = scope === 'football' ? football() : allQuestions();
  // working out each pack walks the whole bank, so it is done once per choice
  const packs = useMemo(() => (scope === 'football' ? PACKS.filter((p) => packQuestions(p.id).every((q) => q.sport === 'football')) : PACKS), [scope]);

  const at = shot ? turns.length - 1 : turns.length;
  const question = game?.questions[at];
  const over = !!game && !shot && turns.length >= game.questions.length;
  const total = sum(turns);
  const todays = saved?.date === today() ? saved.turns : [];

  useEffect(() => {
    void readJson<Streak>(STREAK).then((v) => v && setStreak(v));
  }, []);
  useEffect(() => {
    void readJson<Scope>(SCOPE).then((v) => v === 'football' && setScope('football'));
  }, []);
  useEffect(() => {
    let live = true;
    setSaved(null);
    setBest(0);
    void readJson<Saved>(keyFor(DAILY, scope)).then((v) => live && v && setSaved(v));
    void readJson<number>(keyFor(BEST, scope)).then((v) => live && v && setBest(v));
    return () => { live = false; };
  }, [scope]);
  useEffect(() => {
    if (over && game?.mode === 'unlimited' && total > best) {
      setBest(total);
      void writeJson(keyFor(BEST, game.scope), total);
    }
  }, [over, game, total, best]);

  const reset = () => {
    setShot(null);
    setTyped('');
    setNote('');
    setBoard(null);
    setPreview(PREVIEW);
    setLeft(SECONDS);
  };
  const begin = (next: Game, done: Turn[] = []) => {
    reset();
    setTurns(done);
    setGame(next);
  };
  const startDaily = () => {
    const date = today();
    begin({ mode: 'daily', scope, title: scope === 'football' ? 'Football Daily' : 'Daily', questions: daily(date, SHOTS, pool), timed: true }, saved?.date === date ? saved.turns : []);
  };
  const startFresh = async (mode: 'unlimited' | 'pack' | 'duel', title: string, from: Question[], n: number, timed: boolean) => {
    const seen = new Set((await readJson<string[]>(SEEN)) ?? []);
    const questions = draw(n, seen, from);
    const keep = [...seen].slice(-3000); // enough to avoid repeats without the list growing for ever
    void writeJson(SEEN, [...keep, ...questions.map((q) => q.id!)]);
    begin({ mode, scope, title, questions, timed });
  };

  const shoot = useCallback((points: number, answer: string | null) => {
    if (!question || !game) return;
    Keyboard.dismiss();
    const next = [...turns, { id: question.id!, points, answer }];
    setTurns(next);
    // the rarest answer ever given, for the season recap
    if (answer && points) void readJson<{ points: number }>('scorium:top').then(async (top) => { if (!top || points > top.points) await writeJson('scorium:top', { answer, points }); });
    setShot({ id: ++shots.current, points, side: Math.random() < 0.5 ? -1 : 1 });
    if (game.mode === 'daily') {
      const record = { date: today(), turns: next };
      setSaved(record);
      void writeJson(keyFor(DAILY, game.scope), record);
      if (next.length >= game.questions.length) {
        const s = extend(streak, record.date);
        setStreak(s);
        void writeJson(STREAK, s);
      }
    }
    setTimeout(() => Haptics.notificationAsync(points ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {}), points >= 90 ? LONG_SHOT_HIT : 1500);
    if (points >= 90) setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), LONG_SHOT_HIT + 160);
  }, [question, game, turns, streak]);

  // three seconds to read the question, then the clock; both stop while another tab is showing
  useEffect(() => {
    if (!question || shot || !focused) return;
    if (preview > 0) {
      const t = setTimeout(() => setPreview(preview - 1), 1000);
      return () => clearTimeout(t);
    }
    if (!game?.timed) return;
    const t = setTimeout(() => (left > 1 ? setLeft(left - 1) : shoot(0, null)), 1000);
    return () => clearTimeout(t);
  }, [preview, left, question, shot, focused, shoot, game]);

  const submit = () => {
    if (!question || !typed.trim()) return;
    const v = judge(question, typed);
    if (v.kind === 'goal') return shoot(v.answer.points, v.answer.name);
    setNote(v.kind === 'unclear' ? 'More than one match. Use the full name.' : `"${typed.trim()}" is not on the list. Try another.`);
    setTyped('');
  };
  // in a duel the two players take turns, so even shots belong to the first
  const scoreOf = (player: number) => sum(turns.filter((_, i) => i % 2 === player));
  const duel = game?.mode === 'duel';
  const winner = duel ? (scoreOf(0) === scoreOf(1) ? 'It is a draw' : `Player ${scoreOf(0) > scoreOf(1) ? 1 : 2} wins`) : '';
  const share = () => {
    if (!game) return;
    setCard(true);
  };

  const subtitle = !game ? 'Rare answers go top bins' : over ? game.title : duel ? `Player ${(at % 2) + 1} · ${scoreOf(0)} to ${scoreOf(1)}` : `${game.title} · shot ${at + 1} of ${game.questions.length} · ${total} points`;

  return (
    <Screen tabs title="Scorium" subtitle={subtitle}>
      {!game ? (
        <>
          <View style={{ marginBottom: 14 }}>
            <Chips<Scope> items={[{ id: 'all', label: 'All sports' }, { id: 'football', label: 'Football only' }]} value={scope} onChange={(v) => { setScope(v); void writeJson(SCOPE, v); }} />
          </View>
          <Enter i={1}>
          <Glass variant="liquid" radius={30} contentStyle={{ padding: 20, gap: 12 }}>
            <T k="title">{scope === 'football' ? 'Football Daily' : 'Daily'} {SHOTS}</T>
            <T k="body">Seven free kicks, {SECONDS} seconds each. The same questions for everyone today.</T>
            {todays.length ? <T k="headline">Today: {sum(todays)} points after {todays.length} of {SHOTS}</T> : null}
            {streak ? <T k="caption">Daily streak: {streak.last === today() || Date.parse(today()) - Date.parse(streak.last) <= 86400000 ? streak.n : 0} days · best {streak.best}</T> : null}
            <Button label={todays.length >= SHOTS ? "See today's result" : todays.length ? 'Carry on' : 'Play today'} onPress={startDaily} />
          </Glass>
          </Enter>
          <Enter i={2}>
          <Glass variant="frost" radius={30} style={{ marginTop: 14 }} contentStyle={{ padding: 20, gap: 12 }}>
            <T k="title">Unlimited</T>
            <T k="body">Seven new questions, as often as you like.{best ? ` Your best is ${best}.` : ''}</T>
            <Button label="Play" onPress={() => void startFresh('unlimited', scope === 'football' ? 'Football Unlimited' : 'Unlimited', pool, SHOTS, true)} />
          </Glass>
          </Enter>
          <Enter i={3}>
          <Glass variant="frost" radius={30} style={{ marginTop: 14 }} contentStyle={{ padding: 20, gap: 12 }}>
            <T k="title">Duel</T>
            <T k="body">Two players, one phone, {DUEL_SHOTS} shots each. Pass it over after every kick.</T>
            <Button label="Play" onPress={() => void startFresh('duel', 'Duel', pool, DUEL_SHOTS * 2, true)} />
          </Glass>
          </Enter>
          <Section
            title="Packs"
            right={
              <Press onPress={() => setUntimed((v) => !v)} hitSlop={8}>
                <T k="caption" style={{ color: theme.accentSoft }}>{untimed ? 'Training: no clock' : 'Timed. Tap for no clock'}</T>
              </Press>
            }
          >
            <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16 }}>
              {packs.map((p, i) => (
                <Press key={p.id} onPress={() => void startFresh('pack', p.label, packQuestions(p.id), PACK_SHOTS, !untimed)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.1) }}>
                  <T k="headline" style={{ fontSize: 14 }}>{p.label}</T>
                  <T k="caption">{Math.min(PACK_SHOTS, packQuestions(p.id).length)} shots</T>
                </Press>
              ))}
            </Glass>
          </Section>
          <T k="caption" style={{ marginTop: 14 }}>Points are Scored's own estimate of how rare each answer is, not a count of what other players said.</T>
        </>
      ) : over ? (
        <Glass variant="frost" radius={28} contentStyle={{ padding: 20, gap: 12 }}>
          <CountUp value={duel ? `${scoreOf(0)} - ${scoreOf(1)}` : total} style={{ textAlign: 'center', fontSize: 46, lineHeight: 52 }} />
          <T k="body" style={{ textAlign: 'center' }}>{duel ? winner : `out of ${most(game.questions)} · ${turns.filter((x) => x.points).length} of ${turns.length} scored`}</T>
          {turns.map((x, i) => {
            const q = game.questions[i];
            return (
              <View key={i} style={{ borderTopWidth: 0.5, borderColor: line(0.1), paddingTop: 10, gap: 8 }}>
                <Press onPress={() => setBoard(board === i ? null : i)} style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <T k="caption">{duel ? `Player ${(i % 2) + 1}: ` : ''}{q.q}</T>
                    <T k="headline" style={{ fontSize: 14 }}>{x.answer ?? 'Missed'}</T>
                    <T k="caption" style={{ color: theme.accentSoft }}>{board === i ? 'Hide answers' : 'All answers'}</T>
                  </View>
                  <T k="headline" style={{ color: x.points >= 90 ? GOLD : colors.ink }}>{x.points}</T>
                </Press>
                {board === i ? <Board question={q} /> : null}
              </View>
            );
          })}
          <Button label="Share result" onPress={share} />
          <Button quiet label="Back to Scorium" onPress={() => setGame(null)} />
          {card ? <ShareCard data={{ top: duel ? 'Scorium Duel' : game.mode === 'daily' ? `Scorium ${game.title} ${today()}` : `Scorium ${game.title}`, big: duel ? `${scoreOf(0)} - ${scoreOf(1)}` : String(total), lines: duel ? [winner] : [`out of ${most(game.questions)}`, turns.map((x) => x.points).join('  ')] }} onClose={() => setCard(false)} /> : null}
        </Glass>
      ) : question ? (
        <View style={{ gap: 12 }}>
          <Enter key={`q${at}`}>
          <Glass variant="frost" radius={28} contentStyle={{ padding: 16, gap: 10 }}>
            {game.timed && !shot && !preview ? <TimeBar key={`t${at}`} left={left} /> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T k="caption" style={{ color: theme.accentSoft }}>{SPORTS.find((s) => s.id === question.sport)?.label}</T>
              <T k="headline" style={{ fontSize: 13, color: !shot && !preview && left <= 8 && game.timed ? colors.live : colors.inkDim }}>{shot || preview ? '' : game.timed ? `${left}s` : 'No clock'}</T>
            </View>
            <T k="title" style={{ fontSize: 20, lineHeight: 25 }}>Name {question.q.charAt(0).toLowerCase() + question.q.slice(1)}</T>
            {shot ? null : preview > 0 ? (
              <Beat on={preview} size={1.6}><T k="display" style={{ textAlign: 'center' }}>{preview}</T></Beat>
            ) : (
              <>
                <TextInput
                  autoFocus
                  value={typed}
                  onChangeText={setTyped}
                  onSubmitEditing={submit}
                  submitBehavior="submit"
                  placeholder="Type one name"
                  placeholderTextColor={colors.inkFaint}
                  autoCorrect={false}
                  autoCapitalize="words"
                  returnKeyType="go"
                  style={{ color: colors.ink, fontFamily: font.semibold, fontSize: 16, borderWidth: 1, borderColor: line(0.18), borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}
                />
                {note ? <T k="caption" style={{ color: colors.warn }}>{note}</T> : null}
                <Button label="Shoot" onPress={submit} />
                <Press onPress={() => shoot(0, null)} style={{ alignSelf: 'center', padding: 6 }}>
                  <T k="caption">Skip</T>
                </Press>
              </>
            )}
          </Glass>
          </Enter>
          <FreeKick width={width} shot={shot} />
          {shot ? (
            <Glass variant="frost" radius={28} contentStyle={{ padding: 16, gap: 10 }}>
                <Pop key={shot.id} from={0.3} i={shot.points >= 90 ? 44 : 22}><T k="title" style={{ textAlign: 'center', fontSize: shot.points >= 90 ? 38 : 26, lineHeight: 42, color: shot.points >= 90 ? GOLD : colors.ink }}>+{shot.points}</T></Pop>
                <T k="body" style={{ textAlign: 'center' }}>{turns[turns.length - 1]?.answer ?? 'No answer'}</T>
                <Button label={turns.length >= game.questions.length ? 'See result' : duel ? `Pass to Player ${(turns.length % 2) + 1}` : 'Next shot'} onPress={reset} />
                <Button quiet label={board === at ? 'Hide answers' : 'All answers'} onPress={() => setBoard(board === at ? null : at)} />
                {board === at ? <Board question={question} /> : null}
            </Glass>
          ) : null}
          <Press onPress={() => setGame(null)} style={{ alignSelf: 'center', padding: 8 }}>
            <T k="caption">Leave game</T>
          </Press>
        </View>
      ) : null}
    </Screen>
  );
}
