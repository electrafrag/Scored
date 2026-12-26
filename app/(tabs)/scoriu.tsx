import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { QUESTIONS, Question, draw, judge } from '@/data/scoriu';
import { SPORTS } from '@/data/types';
import { readJson, writeJson } from '@/data/storage';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Penalty, Shot } from '@/ui/Penalty';
import { Press } from '@/ui/Press';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/Text';

const ROUNDS = 10;
const SECONDS = 30;
const BEST = 'scoriu:best';
const SEEN = 'scoriu:seen';
const WORD: Record<number, string> = { 100: 'Top bins. Rarest there is.', 75: 'High in the corner. Rare.', 50: 'Well placed. Solid.', 25: 'In. Fairly common.', 10: 'In. Everyone says that.', 0: 'Saved.' };

type Turn = { question: Question; points: number; answer: string | null };

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} style={{ backgroundColor: theme.accentFill, borderRadius: 999, paddingVertical: 14, alignItems: 'center' }}>
      <T k="headline" style={{ color: '#fff', fontSize: 15 }}>{label}</T>
    </Press>
  );
}

export default function Scoriu() {
  const theme = useTheme();
  const width = useWindowDimensions().width - 36 - 24;
  const focused = useIsFocused();
  const [game, setGame] = useState<Question[] | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [shot, setShot] = useState<Shot | null>(null);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [left, setLeft] = useState(SECONDS);
  const [best, setBest] = useState(0);
  const at = shot ? turns.length - 1 : turns.length;
  const question = game?.[at];
  const total = turns.reduce((n, x) => n + x.points, 0);
  const over = !!game && !shot && turns.length >= game.length;
  const shots = useRef(0);

  useEffect(() => {
    void readJson<number>(BEST).then((v) => v && setBest(v));
  }, []);
  useEffect(() => {
    if (over && total > best) {
      setBest(total);
      void writeJson(BEST, total);
    }
  }, [over, total, best]);

  const shoot = useCallback((points: number, answer: string | null) => {
    if (!question) return;
    Keyboard.dismiss();
    setTurns((x) => [...x, { question, points, answer }]);
    setShot({ id: ++shots.current, points, side: Math.random() < 0.5 ? -1 : 1 });
    setTimeout(() => Haptics.notificationAsync(points ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {}), 760);
  }, [question]);

  // the clock stops while another tab is showing
  useEffect(() => {
    if (!question || shot || !focused) return;
    const t = setTimeout(() => (left > 1 ? setLeft(left - 1) : shoot(0, null)), 1000);
    return () => clearTimeout(t);
  }, [left, question, shot, focused, shoot]);

  const clear = () => {
    setShot(null);
    setTyped('');
    setNote('');
    setLeft(SECONDS);
  };
  const start = () => {
    clear();
    setTurns([]);
    void readJson<string[]>(SEEN).then((old) => {
      const seen = new Set(old ?? []);
      const next = draw(ROUNDS, seen);
      // once nearly everything has been asked, the round starts over
      const keep = seen.size > QUESTIONS.length - 60 ? [] : [...seen];
      void writeJson(SEEN, [...keep, ...next.map((q) => q.id!)]);
      setGame(next);
    });
  };
  const submit = () => {
    if (!question || !typed.trim()) return;
    const v = judge(question, typed);
    if (v.kind === 'goal') return shoot(v.answer.points, v.answer.name);
    setNote(v.kind === 'unclear' ? 'More than one match. Use the full name.' : `"${typed.trim()}" is not on the list. Try another.`);
    setTyped('');
  };

  return (
    <Screen tabs title="Scoriu" subtitle={game && !over ? `Question ${at + 1} of ${game.length} · ${total} points` : best ? `Best: ${best} of ${ROUNDS * 100}` : 'Rare answers score more'}>
      {!game || over ? (
        <Glass variant="frost" radius={28} contentStyle={{ padding: 20, gap: 14 }}>
          {over ? (
            <>
              <T k="display" style={{ textAlign: 'center', fontSize: 46, lineHeight: 52 }}>{total}</T>
              <T k="body" style={{ textAlign: 'center' }}>{turns.filter((x) => x.points).length} of {turns.length} scored{total >= best && total > 0 ? '. Your best yet.' : ''}</T>
              {turns.map((x, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 10, borderTopWidth: 0.5, borderColor: line(0.1), paddingTop: 10 }}>
                  <View style={{ flex: 1 }}>
                    <T k="caption">{x.question.q}</T>
                    <T k="headline" style={{ fontSize: 14 }}>{x.answer ?? `Missed. ${x.question.answers[0].name} was worth ${x.question.answers[0].points}.`}</T>
                  </View>
                  <T k="headline" style={{ color: x.points === 100 ? '#FFD54A' : colors.ink }}>{x.points}</T>
                </View>
              ))}
            </>
          ) : (
            <T k="body" style={{ color: colors.ink }}>Ten questions across the sports in Scored. Name one correct answer to each. The rarer it is, the closer your penalty goes to the top corner. Only the rarest answers are worth 100.</T>
          )}
          <Button label={over ? 'Play again' : 'Start'} onPress={start} />
          <T k="caption">Points are Scored's own estimate of how rare each answer is, not a count of what other players said.</T>
        </Glass>
      ) : question ? (
        <View style={{ gap: 12 }}>
          <Glass variant="frost" radius={28} contentStyle={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T k="caption" style={{ color: theme.accentSoft }}>{SPORTS.find((s) => s.id === question.sport)?.label}</T>
              <T k="caption" style={{ color: !shot && left <= 8 ? colors.live : colors.inkDim }}>{shot ? '' : `${left}s`}</T>
            </View>
            <T k="title" style={{ fontSize: 20, lineHeight: 25 }}>Name {question.q.charAt(0).toLowerCase() + question.q.slice(1)}</T>
            {shot ? null : (
              <>
                <TextInput
                  value={typed}
                  onChangeText={setTyped}
                  onSubmitEditing={submit}
                  submitBehavior="submit"
                  placeholder="Type your answer"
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
          <Glass variant="frost" radius={28} contentStyle={{ padding: 12, gap: 8 }}>
            <Penalty width={width} shot={shot} accent={theme.accent} />
            {shot ? (
              <>
                <T k="title" style={{ textAlign: 'center', color: shot.points === 100 ? '#FFD54A' : colors.ink }}>+{shot.points}</T>
                <T k="body" style={{ textAlign: 'center' }}>{WORD[shot.points]}{turns[turns.length - 1]?.answer ? ` ${turns[turns.length - 1].answer}.` : ''}</T>
                <Button label={turns.length >= game.length ? 'See result' : 'Next question'} onPress={clear} />
              </>
            ) : null}
          </Glass>
        </View>
      ) : null}
    </Screen>
  );
}
