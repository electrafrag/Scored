import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Share, TextInput, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { PACKS, QUESTIONS, Question, TIERS, daily, draw, judge, packQuestions } from '@/data/scorium';
import { SPORTS } from '@/data/types';
import { readJson, writeJson } from '@/data/storage';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { FreeKick, Shot } from '@/ui/FreeKick';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { T } from '@/ui/Text';

const SHOTS = 7;
const PACK_SHOTS = 14;
const PREVIEW = 3;
const SECONDS = 25;
const SEEN = 'scoriu:seen';
const DAILY = 'scorium:daily';
const BEST = 'scorium:best';
const GOLD = '#FFD54A';

type Turn = { id: string; points: number; answer: string | null };
type Game = { mode: 'daily' | 'unlimited' | 'pack'; title: string; questions: Question[]; timed: boolean };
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
    <View style={{ gap: 8 }}>
      {TIERS.map((tier) => {
        const names = question.answers.filter((a) => a.points === tier).map((a) => a.name);
        return names.length ? (
          <View key={tier} style={{ flexDirection: 'row', gap: 10 }}>
            <T k="headline" style={{ width: 34, fontSize: 13, color: tier === 100 ? GOLD : colors.ink }}>{tier}</T>
            <T k="body" style={{ flex: 1, fontSize: 13 }}>{names.join(', ')}</T>
          </View>
        ) : null;
      })}
    </View>
  );
}

export default function Scorium() {
  const theme = useTheme();
  const width = useWindowDimensions().width - 36 - 20;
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
  const shots = useRef(0);

  const at = shot ? turns.length - 1 : turns.length;
  const question = game?.questions[at];
  const over = !!game && !shot && turns.length >= game.questions.length;
  const total = sum(turns);
  const todays = saved?.date === today() ? saved.turns : [];

  useEffect(() => {
    void readJson<Saved>(DAILY).then((v) => v && setSaved(v));
    void readJson<number>(BEST).then((v) => v && setBest(v));
  }, []);
  useEffect(() => {
    if (over && game?.mode === 'unlimited' && total > best) {
      setBest(total);
      void writeJson(BEST, total);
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
    begin({ mode: 'daily', title: 'Daily', questions: daily(date, SHOTS), timed: true }, saved?.date === date ? saved.turns : []);
  };
  const startFresh = async (mode: 'unlimited' | 'pack', title: string, pool: Question[], n: number, timed: boolean) => {
    const seen = new Set((await readJson<string[]>(SEEN)) ?? []);
    const questions = draw(n, seen, pool);
    const keep = seen.size > QUESTIONS.length - 60 ? [] : [...seen];
    void writeJson(SEEN, [...keep, ...questions.map((q) => q.id!)]);
    begin({ mode, title, questions, timed });
  };

  const shoot = useCallback((points: number, answer: string | null) => {
    if (!question || !game) return;
    Keyboard.dismiss();
    const next = [...turns, { id: question.id!, points, answer }];
    setTurns(next);
    setShot({ id: ++shots.current, points, side: Math.random() < 0.5 ? -1 : 1 });
    if (game.mode === 'daily') {
      const record = { date: today(), turns: next };
      setSaved(record);
      void writeJson(DAILY, record);
    }
    setTimeout(() => Haptics.notificationAsync(points ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {}), 1500);
  }, [question, game, turns]);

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
  const share = () => {
    if (!game) return;
    const head = game.mode === 'daily' ? `Scorium Daily ${today()}` : `Scorium ${game.title}`;
    void Share.share({ message: `${head}\n${total} of ${most(game.questions)}\n${turns.map((x, i) => `${i + 1}. ${x.points}`).join('\n')}\nPlayed in Scored` }).catch(() => {});
  };

  const subtitle = !game ? 'Rare answers go top bins' : over ? game.title : `${game.title} · shot ${at + 1} of ${game.questions.length} · ${total} points`;

  return (
    <Screen tabs title="Scorium" subtitle={subtitle}>
      {!game ? (
        <>
          <Glass variant="liquid" radius={30} contentStyle={{ padding: 20, gap: 12 }}>
            <T k="title">Daily {SHOTS}</T>
            <T k="body">Seven free kicks, {SECONDS} seconds each. The same questions for everyone today.</T>
            {todays.length ? <T k="headline">Today: {sum(todays)} points after {todays.length} of {SHOTS}</T> : null}
            <Button label={todays.length >= SHOTS ? "See today's result" : todays.length ? 'Carry on' : 'Play today'} onPress={startDaily} />
          </Glass>
          <Glass variant="frost" radius={30} style={{ marginTop: 14 }} contentStyle={{ padding: 20, gap: 12 }}>
            <T k="title">Unlimited</T>
            <T k="body">Seven new questions, as often as you like.{best ? ` Your best is ${best}.` : ''}</T>
            <Button label="Play" onPress={() => void startFresh('unlimited', 'Unlimited', QUESTIONS, SHOTS, true)} />
          </Glass>
          <Section
            title="Packs"
            right={
              <Press onPress={() => setUntimed((v) => !v)} hitSlop={8}>
                <T k="caption" style={{ color: theme.accentSoft }}>{untimed ? 'Training: no clock' : 'Timed. Tap for no clock'}</T>
              </Press>
            }
          >
            <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16 }}>
              {PACKS.map((p, i) => (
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
          <T k="display" style={{ textAlign: 'center', fontSize: 46, lineHeight: 52 }}>{total}</T>
          <T k="body" style={{ textAlign: 'center' }}>out of {most(game.questions)} · {turns.filter((x) => x.points).length} of {turns.length} scored</T>
          {turns.map((x, i) => {
            const q = game.questions[i];
            return (
              <View key={i} style={{ borderTopWidth: 0.5, borderColor: line(0.1), paddingTop: 10, gap: 8 }}>
                <Press onPress={() => setBoard(board === i ? null : i)} style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <T k="caption">{q.q}</T>
                    <T k="headline" style={{ fontSize: 14 }}>{x.answer ?? 'Missed'}</T>
                    <T k="caption" style={{ color: theme.accentSoft }}>{board === i ? 'Hide answers' : 'All answers'}</T>
                  </View>
                  <T k="headline" style={{ color: x.points === 100 ? GOLD : colors.ink }}>{x.points}</T>
                </Press>
                {board === i ? <Board question={q} /> : null}
              </View>
            );
          })}
          <Button label="Share result" onPress={share} />
          <Button quiet label="Back to Scorium" onPress={() => setGame(null)} />
        </Glass>
      ) : question ? (
        <View style={{ gap: 12 }}>
          <Glass variant="frost" radius={28} contentStyle={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T k="caption" style={{ color: theme.accentSoft }}>{SPORTS.find((s) => s.id === question.sport)?.label}</T>
              <T k="headline" style={{ fontSize: 13, color: !shot && !preview && left <= 8 && game.timed ? colors.live : colors.inkDim }}>{shot || preview ? '' : game.timed ? `${left}s` : 'No clock'}</T>
            </View>
            <T k="title" style={{ fontSize: 20, lineHeight: 25 }}>Name {question.q.charAt(0).toLowerCase() + question.q.slice(1)}</T>
            {shot ? null : preview > 0 ? (
              <T k="display" style={{ textAlign: 'center' }}>{preview}</T>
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
          <Glass variant="frost" radius={28} contentStyle={{ padding: 10, gap: 10 }}>
            <FreeKick width={width} shot={shot} accent={theme.accent} />
            {shot ? (
              <View style={{ padding: 6, gap: 10 }}>
                <T k="title" style={{ textAlign: 'center', color: shot.points === 100 ? GOLD : colors.ink }}>+{shot.points}</T>
                <T k="body" style={{ textAlign: 'center' }}>{turns[turns.length - 1]?.answer ?? 'No answer'}</T>
                <Button label={turns.length >= game.questions.length ? 'See result' : 'Next shot'} onPress={reset} />
                <Button quiet label={board === at ? 'Hide answers' : 'All answers'} onPress={() => setBoard(board === at ? null : at)} />
                {board === at ? <Board question={question} /> : null}
              </View>
            ) : null}
          </Glass>
          <Press onPress={() => setGame(null)} style={{ alignSelf: 'center', padding: 8 }}>
            <T k="caption">Leave game</T>
          </Press>
        </View>
      ) : null}
    </Screen>
  );
}
