import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Keyboard, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Zap } from 'lucide-react-native';
import { judge, type Question } from '@/data/scorium';
import { extend, type Streak } from '@/data/predict';
import { readJson, writeJson } from '@/data/storage';
import { tap } from '@/services/haptics';
import { getRound, record, RUSH_SECONDS, SECONDS, setRound, sum, today, type Round, type Turn } from '@/state/round';
import { useTheme } from '@/theme/theme';
import { font } from '@/theme/tokens';
import { FINISHES, finishOf, FreeKick, hitAfter, type Shot } from '@/ui/FreeKick';
import { Glass } from '@/ui/Glass';
import { CountUp, Pop } from '@/ui/Motion';
import { Press } from '@/ui/Press';
import { ShareCard } from '@/ui/ShareCard';
import { useCover } from '@/ui/cover';
import { T } from '@/ui/Text';

const GOLD = '#FFD54A';
// the pitch is always a night match, so this screen keeps its own inks in both themes
const INK = '#FFFFFF';
const DIM = 'rgba(255,255,255,0.68)';
const LINE = 'rgba(255,255,255,0.14)';
const PANEL = 'rgba(8,11,22,0.78)';

function Button({ label, onPress, quiet, style }: { label: string; onPress: () => void; quiet?: boolean; style?: object }) {
  return (
    <Press onPress={onPress} style={[{ backgroundColor: quiet ? 'rgba(255,255,255,0.12)' : INK, borderRadius: 14, height: 50, alignItems: 'center', justifyContent: 'center' }, style]}>
      <T k="headline" style={{ color: quiet ? INK : '#0A0D18', fontSize: 15 }}>{label}</T>
    </Press>
  );
}

/** One mark per shot: empty, missed, scored, or gold for top bins. */
function Marks({ turns, n, at }: { turns: Turn[]; n: number; at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
      {Array.from({ length: n }, (_, i) => {
        const t = turns[i];
        const raw = t ? (t.power ? t.points / 2 : t.points) : 0;
        return <View key={i} style={{ width: n > 8 ? 12 : 18, height: 4, borderRadius: 2, backgroundColor: !t ? (i === at ? INK : 'rgba(255,255,255,0.25)') : !t.points ? '#FF4D6D' : raw >= 90 ? GOLD : '#34D399' }} />;
      })}
    </View>
  );
}

function Hud({ left, mid, right, onClose, top }: { left: [string, string | number]; mid: React.ReactNode; right: [string, string | number]; onClose: () => void; top: number }) {
  const cell = ([label, value]: [string, string | number], end?: boolean) => (
    <View style={{ minWidth: 64, alignItems: end ? 'flex-end' : 'flex-start' }}>
      <T k="caption" style={{ color: DIM, fontSize: 11 }}>{label}</T>
      <CountUp value={value} style={{ color: INK, fontSize: 24, lineHeight: 28 }} />
    </View>
  );
  return (
    <View style={{ position: 'absolute', top, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Press onPress={onClose} accessibilityLabel="Leave the game" hitSlop={8}>
        <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}><X size={19} color={INK} /></View>
      </Press>
      {cell(left)}
      <View style={{ flex: 1, alignItems: 'center', gap: 7 }}>{mid}</View>
      {cell(right, true)}
    </View>
  );
}

/** The clock as a bar along the top of the question, drained by one native animation a second. */
function Clock({ left, of }: { left: number; of: number }) {
  const [v] = useState(() => new Animated.Value(left / of));
  useEffect(() => {
    const a = Animated.timing(v, { toValue: Math.max(0, left - 1) / of, duration: 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [v, left, of]);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: LINE }}>
      <Animated.View style={{ height: 3, backgroundColor: left <= 8 ? '#FF4D6D' : INK, transformOrigin: 'left', transform: [{ scaleX: v }] }} />
    </View>
  );
}

/** From tap-in to top bins: the bar runs up to where this answer finished. */
function Meter({ points, wait }: { points: number; wait: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = Animated.timing(v, { toValue: points / 100, delay: wait, duration: 300 + points * 7, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, points, wait]);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: LINE }}>
        <Animated.View style={{ height: 8, borderRadius: 4, backgroundColor: points >= 90 ? GOLD : INK, transformOrigin: 'left', transform: [{ scaleX: v }] }} />
        {FINISHES.slice(1).map((f) => <View key={f.from} style={{ position: 'absolute', left: `${f.from}%`, top: 0, bottom: 0, width: 2, backgroundColor: '#0B0E1A' }} />)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T k="caption" style={{ color: DIM, fontSize: 11 }}>Common</T>
        <T k="caption" style={{ color: DIM, fontSize: 11 }}>Rare</T>
      </View>
    </View>
  );
}

/** Every accepted answer, rarest first, with the one that was given marked. */
function Answers({ question, given = [] }: { question: Question; given?: string[] }) {
  return (
    <View>
      {[...question.answers].sort((a, b) => b.points - a.points).map((a) => {
        const mine = given.includes(a.name);
        return (
          <View key={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, borderBottomWidth: 0.5, borderColor: LINE }}>
            <T k="headline" style={{ width: 28, fontSize: 14, fontFamily: font.display, color: a.points >= 90 ? GOLD : DIM }}>{a.points}</T>
            <T k="body" style={{ flex: 1, color: mine ? '#34D399' : INK }}>{a.name}</T>
            {mine ? <T k="caption" style={{ color: '#34D399' }}>Yours</T> : null}
          </View>
        );
      })}
    </View>
  );
}

export default function Play() {
  const r = useRouter();
  const [round, change] = useState(() => getRound());
  useCover(true);
  useEffect(() => {
    if (!round) r.replace('/scorium');
  }, [round, r]);
  if (!round) return <View style={{ flex: 1, backgroundColor: '#04060E' }} />;
  const again = (next: Round | null) => { setRound(next); if (next) change(next); else if (r.canGoBack()) r.back(); else r.replace('/scorium'); };
  return round.mode === 'rush' ? <Rush round={round} onEnd={again} /> : <Kicks round={round} onEnd={again} />;
}

function Leave({ note, onStay, onLeave }: { note: string; onStay: () => void; onLeave: () => void }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(3,5,12,0.72)', justifyContent: 'center', padding: 24 }}>
      <Pop from={0.94}>
        <View style={{ backgroundColor: '#121729', borderRadius: 22, padding: 20, gap: 14, borderWidth: 1, borderColor: LINE }}>
          <T k="title" style={{ color: INK, fontSize: 20 }}>Leave this game?</T>
          <T k="body" style={{ color: DIM }}>{note}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button quiet label="Leave" onPress={onLeave} style={{ flex: 1 }} />
            <Button label="Keep playing" onPress={onStay} style={{ flex: 1 }} />
          </View>
        </View>
      </Pop>
    </View>
  );
}

/** The back gesture asks before it throws a game away. */
function useAskFirst(active: boolean) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setAsking((v) => !v); return true; });
    return () => sub.remove();
  }, [active]);
  return [asking, setAsking] as const;
}

function Field({ value, onChange, onSubmit, label, placeholder }: { value: string; onChange: (v: string) => void; onSubmit: () => void; label: string; placeholder: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <TextInput
        autoFocus value={value} onChangeText={onChange} onSubmitEditing={onSubmit} submitBehavior="submit"
        placeholder={placeholder} placeholderTextColor="rgba(255,255,255,0.45)" autoCorrect={false} autoCapitalize="words" returnKeyType="go" selectionColor={INK}
        style={{ flex: 1, minWidth: 0, height: 50, color: INK, fontFamily: font.semibold, fontSize: 16, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingHorizontal: 14 }}
      />
      <Button label={label} onPress={onSubmit} style={{ paddingHorizontal: 20 }} />
    </View>
  );
}

function Kicks({ round, onEnd }: { round: Round; onEnd: (r: Round | null) => void }) {
  const { width, height } = useWindowDimensions();
  const pad = useSafeAreaInsets();
  const focused = useIsFocused();
  const n = round.questions.length;
  const [turns, setTurns] = useState<Turn[]>(round.turns);
  const [shot, setShot] = useState<Shot | null>(null);
  const [landed, setLanded] = useState(false);
  const [left, setLeft] = useState(SECONDS);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [armed, setArmed] = useState(false);
  const [list, setList] = useState(false);
  const shots = useRef(0);
  const duel = round.mode === 'duel';
  const at = shot ? turns.length - 1 : turns.length;
  const question = round.questions[at];
  const over = !shot && turns.length >= n;
  const [asking, setAsking] = useAskFirst(!over);
  const spent = turns.some((t) => t.power);
  const last = turns[turns.length - 1];
  const scoreOf = (p: number) => sum(turns.filter((_, i) => i % 2 === p));

  const shoot = useCallback((points: number, answer: string | null) => {
    if (!question) return;
    Keyboard.dismiss();
    const power = armed && points > 0;
    const next = [...turns, { id: question.id!, points: power ? points * 2 : points, answer, ...(armed ? { power: true } : {}) }];
    const kick: Shot = { id: ++shots.current, points, side: Math.random() < 0.5 ? -1 : 1 };
    setTurns(next);
    setShot(kick);
    setLanded(false);
    setArmed(false);
    if (answer && points) void readJson<{ points: number }>('scorium:top').then((top) => { if (!top || points > top.points) void writeJson('scorium:top', { answer, points }); });
    if (round.mode === 'daily' && round.saveAs) {
      const date = round.date ?? today(); // a game that runs past midnight still belongs to the day it began
      void writeJson(round.saveAs, { date, turns: next });
      if (next.length >= n) void readJson<Streak>('scorium:streak').then((s) => writeJson('scorium:streak', extend(s, date)));
    }
    if (next.length >= n) void record(round, next);
  }, [question, turns, armed, round, n]);

  // the panel, the points and the buzz all wait for the ball
  useEffect(() => {
    if (!shot) return;
    const t = setTimeout(() => { setLanded(true); tap(shot.points ? 'success' : 'error'); }, hitAfter(shot));
    const u = shot.points >= 90 ? setTimeout(() => tap('heavy'), hitAfter(shot) + 160) : undefined;
    return () => { clearTimeout(t); clearTimeout(u); };
  }, [shot]);

  // kept out of the clock's effect, or touching the power shot would start the current second again
  const miss = useRef(() => {});
  useEffect(() => { miss.current = () => shoot(0, null); }, [shoot]);
  useEffect(() => {
    if (!question || shot || over || !focused || asking || !round.timed) return;
    const t = setTimeout(() => (left > 1 ? setLeft(left - 1) : miss.current()), 1000);
    return () => clearTimeout(t);
  }, [left, question, shot, over, focused, asking, round.timed]);

  const submit = () => {
    if (!question || !typed.trim()) return;
    const v = judge(question, typed);
    if (v.kind === 'goal') return shoot(v.answer.points, v.answer.name);
    tap('error');
    setNote(v.kind === 'unclear' ? 'More than one match. Use the full name.' : `"${typed.trim()}" is not on the list.`);
    setTyped('');
  };
  const next = () => { setShot(null); setLanded(false); setTyped(''); setNote(''); setList(false); setLeft(SECONDS); };

  if (over) return <FullTime round={round} turns={turns} onEnd={onEnd} />;
  const top = pad.top + 8;
  return (
    <View style={{ flex: 1, backgroundColor: '#04060E' }}>
      <View style={{ position: 'absolute' }}><FreeKick width={width} height={height} shot={shot} /></View>
      <LinearGradient pointerEvents="none" colors={['rgba(4,6,14,0.92)', 'rgba(4,6,14,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 210 }} />
      <Hud
        top={top}
        left={duel ? ['Player 1', scoreOf(0)] : ['Goals', turns.filter((t) => t.points && (t !== last || !shot || landed)).length]}
        mid={<><T k="caption" style={{ color: INK }}>{duel ? `Player ${(at % 2) + 1} to shoot` : `${at + 1} of ${n}`}</T><Marks turns={shot && !landed ? turns.slice(0, -1) : turns} n={n} at={at} /></>}
        right={duel ? ['Player 2', scoreOf(1)] : ['Score', sum(shot && !landed ? turns.slice(0, -1) : turns)]}
        onClose={() => setAsking(true)}
      />

      {!shot ? (
        <Pop key={at} from={0.96} style={{ position: 'absolute', top: top + 58, left: 14, right: 14 }}>
          <View style={{ backgroundColor: PANEL, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: LINE }}>
            {round.timed ? <Clock key={`c${at}`} left={left} of={SECONDS} /> : null}
            <View style={{ padding: 16, gap: 12 }}>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <T k="title" style={{ flex: 1, color: INK, fontSize: 20, lineHeight: 25 }}>Name {question.q.charAt(0).toLowerCase() + question.q.slice(1)}</T>
                {round.timed ? <T k="num" style={{ color: left <= 8 ? '#FF4D6D' : INK, fontSize: 26, lineHeight: 30, minWidth: 34, textAlign: 'right' }}>{left}</T> : null}
              </View>
              <Field value={typed} onChange={(v) => { setTyped(v); if (note) setNote(''); }} onSubmit={submit} label="Shoot" placeholder="Your answer" />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
                {note ? <T k="caption" numberOfLines={1} style={{ color: GOLD, flex: 1 }}>{note}</T> : duel ? <View /> : (
                  <Press disabled={spent} onPress={() => setArmed((v) => !v)} accessibilityState={{ selected: armed, disabled: spent }} accessibilityLabel="Power shot, doubles this answer, once a game">
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 16, opacity: spent ? 0.4 : 1, backgroundColor: armed ? GOLD : 'rgba(255,255,255,0.1)' }}>
                      <Zap size={14} color={armed ? '#0A0D18' : GOLD} fill={armed ? '#0A0D18' : GOLD} />
                      <T k="caption" style={{ color: armed ? '#0A0D18' : INK }}>{spent ? 'Power shot used' : armed ? 'Power shot on: points x2' : 'Power shot'}</T>
                    </View>
                  </Press>
                )}
                <Press onPress={() => shoot(0, null)} hitSlop={10}><T k="caption" style={{ color: DIM, paddingLeft: 12 }}>I don't know</T></Press>
              </View>
            </View>
          </View>
        </Pop>
      ) : landed && last ? (
        <Pop key={`r${shot.id}`} from={0.95} style={{ position: 'absolute', left: 14, right: 14, bottom: pad.bottom + 14 }}>
          <View style={{ backgroundColor: PANEL, borderRadius: 22, borderWidth: 1, borderColor: LINE, padding: 18, gap: 14, maxHeight: height * 0.62 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T k="caption" style={{ color: shot.points >= 90 ? GOLD : DIM }}>{finishOf(shot.points)}{last.power && shot.points ? ', power shot' : ''}</T>
                <T k="title" numberOfLines={2} style={{ color: INK, fontSize: 21, lineHeight: 26 }}>{last.answer ?? 'No answer'}</T>
              </View>
              <CountUp value={last.points} format={(x) => `+${Math.round(x)}`} style={{ color: shot.points >= 90 ? GOLD : INK, fontSize: 38, lineHeight: 42 }} />
            </View>
            {shot.points ? <Meter points={shot.points} wait={120} /> : null}
            {list ? <ScrollView style={{ flexGrow: 0 }} showsVerticalScrollIndicator={false}><Answers question={question} given={last.answer ? [last.answer] : []} /></ScrollView> : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button quiet label={list ? 'Hide answers' : 'All answers'} onPress={() => setList((v) => !v)} style={{ flex: 1 }} />
              <Button label={turns.length >= n ? 'Full time' : duel ? `Player ${(turns.length % 2) + 1}` : 'Next'} onPress={next} style={{ flex: 1 }} />
            </View>
          </View>
        </Pop>
      ) : null}
      {asking ? <Leave note={round.mode === 'daily' ? "The shots you've taken are saved. You can carry on later today." : 'This game will not be saved.'} onStay={() => setAsking(false)} onLeave={() => onEnd(null)} /> : null}
    </View>
  );
}

/** One question, one minute, as many answers as you can name. */
function Rush({ round, onEnd }: { round: Round; onEnd: (r: Round | null) => void }) {
  const { width, height } = useWindowDimensions();
  const pad = useSafeAreaInsets();
  const focused = useIsFocused();
  const question = round.questions[0];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [left, setLeft] = useState(RUSH_SECONDS);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useAskFirst(!done);
  // kept out of the clock's effect, or every right answer would start the current second again
  const finish = useRef(() => {});
  useEffect(() => { finish.current = () => { Keyboard.dismiss(); setDone(true); void record(round, turns); }; }, [round, turns]);
  useEffect(() => {
    if (done || !focused || asking) return;
    const t = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      finish.current();
    }, 1000);
    return () => clearTimeout(t);
  }, [left, done, focused, asking]);
  const submit = () => {
    if (!typed.trim()) return;
    const v = judge(question, typed);
    if (v.kind === 'goal') {
      const { answer } = v;
      if (turns.some((t) => t.answer === answer.name)) setNote(`${answer.name} is already in.`);
      else {
        const all = [...turns, { id: question.id!, points: answer.points, answer: answer.name }];
        setTurns(all);
        setNote('');
        tap('success');
        if (all.length === question.answers.length) { Keyboard.dismiss(); setDone(true); void record(round, all); }
      }
    } else { tap('error'); setNote(v.kind === 'unclear' ? 'Use the full name.' : `"${typed.trim()}" is not on the list.`); }
    setTyped('');
  };
  if (done) return <FullTime round={round} turns={turns} onEnd={onEnd} />;
  const top = pad.top + 8;
  return (
    <View style={{ flex: 1, backgroundColor: '#04060E' }}>
      <View style={{ position: 'absolute', opacity: 0.55 }}><FreeKick width={width} height={height} shot={null} /></View>
      <LinearGradient pointerEvents="none" colors={['rgba(4,6,14,0.95)', 'rgba(4,6,14,0.35)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      <Hud top={top} left={['Goals', turns.length]} mid={<T k="num" style={{ color: left <= 10 ? '#FF4D6D' : INK, fontSize: 30, lineHeight: 34 }}>{left}</T>} right={['Score', sum(turns)]} onClose={() => setAsking(true)} />
      <View style={{ position: 'absolute', top: top + 58, left: 14, right: 14, gap: 12 }}>
        <View style={{ backgroundColor: PANEL, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: LINE }}>
          <Clock left={left} of={RUSH_SECONDS} />
          <View style={{ padding: 16, gap: 12 }}>
            <T k="title" style={{ color: INK, fontSize: 20, lineHeight: 25 }}>Name {question.q.charAt(0).toLowerCase() + question.q.slice(1)}</T>
            <Field value={typed} onChange={setTyped} onSubmit={submit} label="Score" placeholder="Keep them coming" />
            <T k="caption" style={{ color: note ? GOLD : DIM }}>{note || `${question.answers.length - turns.length} answers left to find`}</T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...turns].reverse().slice(0, 14).map((t) => (
            <Pop key={t.answer} from={0.6}>
              <View style={{ flexDirection: 'row', gap: 7, backgroundColor: PANEL, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8, borderWidth: 1, borderColor: t.points >= 90 ? GOLD : LINE }}>
                <T k="caption" style={{ color: INK }}>{t.answer}</T>
                <T k="caption" style={{ color: t.points >= 90 ? GOLD : DIM }}>{t.points}</T>
              </View>
            </Pop>
          ))}
        </View>
      </View>
      {asking ? <Leave note="This game will not be saved." onStay={() => setAsking(false)} onLeave={() => onEnd(null)} /> : null}
    </View>
  );
}

function FullTime({ round, turns, onEnd }: { round: Round; turns: Turn[]; onEnd: (r: Round | null) => void }) {
  const pad = useSafeAreaInsets();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<number | null>(null);
  const [card, setCard] = useState(false);
  const duel = round.mode === 'duel';
  const rush = round.mode === 'rush';
  const a = sum(turns.filter((_, i) => i % 2 === 0));
  const b = sum(turns.filter((_, i) => i % 2 === 1));
  const big = duel ? `${a} - ${b}` : sum(turns);
  const goals = turns.filter((t) => t.points).length;
  const bins = turns.filter((t) => (t.power ? t.points / 2 : t.points) >= 90).length;
  const best = useMemo(() => [...turns].sort((x, y) => y.points - x.points)[0], [turns]);
  const line = duel ? (a === b ? 'It is a draw' : `Player ${a > b ? 1 : 2} wins`) : rush ? `${goals} of ${round.questions[0].answers.length} found` : `${goals} of ${turns.length} scored`;
  return (
    <View style={{ flex: 1, backgroundColor: '#04060E' }}>
      <LinearGradient pointerEvents="none" colors={[theme.accent, '#04060E']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360, opacity: 0.5 }} />
      <ScrollView contentContainerStyle={{ paddingTop: pad.top + 28, paddingBottom: pad.bottom + 92, paddingHorizontal: 18, gap: 22 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <T k="caption" style={{ color: DIM }}>Full time, {round.title}</T>
          <CountUp value={big} style={{ color: INK, fontSize: 76, lineHeight: 84, letterSpacing: -2 }} />
          <T k="headline" style={{ color: INK }}>{line}</T>
        </View>
        {duel ? null : (
          <View style={{ flexDirection: 'row' }}>
            {([['Goals', goals], ['Top bins', bins], ['Best', best?.points ?? 0]] as const).map(([label, value], i) => (
              <View key={label} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: LINE }}>
                <T k="num" style={{ color: INK, fontSize: 24 }}>{value}</T>
                <T k="caption" style={{ color: DIM }}>{label}</T>
              </View>
            ))}
          </View>
        )}
        {rush ? <Answers question={round.questions[0]} given={turns.map((t) => t.answer!)} /> : (
          <View>
            {turns.map((t, i) => (
              <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderColor: LINE }}>
                <Press onPress={() => setOpen(open === i ? null : i)} scale={0.99} style={{ flexDirection: 'row', gap: 14, paddingVertical: 13, alignItems: 'center' }}>
                  <T k="num" style={{ width: 46, fontSize: 22, color: !t.points ? '#FF4D6D' : (t.power ? t.points / 2 : t.points) >= 90 ? GOLD : INK }}>{t.points}</T>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T k="headline" style={{ color: INK, fontSize: 15 }}>{t.answer ?? 'No answer'}</T>
                    <T k="caption" style={{ color: DIM }}>{duel ? `Player ${(i % 2) + 1}. ` : ''}{round.questions[i].q}</T>
                  </View>
                  <T k="caption" style={{ color: DIM }}>{open === i ? 'Hide' : 'Answers'}</T>
                </Press>
                {open === i ? <View style={{ paddingBottom: 12 }}><Answers question={round.questions[i]} given={t.answer ? [t.answer] : []} /></View> : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <View style={{ position: 'absolute', left: 18, right: 18, bottom: pad.bottom + 16, flexDirection: 'row', gap: 10 }}>
        <Glass variant="flat" radius={18} style={{ flex: 1 }}><Button quiet label="Share" onPress={() => setCard(true)} /></Glass>
        <Button label="Done" onPress={() => onEnd(null)} style={{ flex: 1, width: width / 2 - 23 }} />
      </View>
      {card ? <ShareCard data={{ top: `Scorium ${round.title}`, big: String(big), lines: [line, rush || duel ? '' : turns.map((t) => t.points).join('  ')].filter(Boolean) }} onClose={() => setCard(false)} /> : null}
    </View>
  );
}
