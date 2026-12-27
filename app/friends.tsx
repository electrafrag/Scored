import React, { useEffect, useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { loadMatchDetail } from '@/data/espn';
import { Pick, Results, makeCode, readCode, score } from '@/data/friends';
import { getState, patch, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { T } from '@/ui/Text';

const mine = (): Pick[] => Object.values(getState().predictions).filter((p) => p.made).map((p) => ({ ...p, made: p.made! }));

/** Looks up final scores for every finished match anyone in the league predicted. */
async function settle(): Promise<boolean> {
  const { friends, results, predictions } = getState();
  const found: Results = { ...results };
  for (const p of Object.values(predictions)) if (p.result) found[p.id] = p.result;
  const due = new Map(friends.flatMap((f) => f.picks).concat(mine()).filter((p) => !found[p.id] && Date.now() > p.kickoff + 100 * 60_000).map((p) => [p.id, p]));
  let failed = false;
  for (const p of [...due.values()].slice(0, 30)) {
    try {
      const { match } = await loadMatchDetail(p.id, p.feed);
      if (match.off) found[p.id] = 'void';
      else if (match.status === 'finished' && match.homeScore != null && match.awayScore != null) found[p.id] = { h: match.homeScore, a: match.awayScore };
    } catch {
      failed = true;
    }
  }
  patch({ results: found });
  return failed;
}

export default function FriendsLeague() {
  const theme = useTheme();
  const name = useStore((s) => s.name);
  const friends = useStore((s) => s.friends);
  const results = useStore((s) => s.results);
  const predictions = useStore((s) => s.predictions);
  const [pasted, setPasted] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    void settle().then((failed) => failed && setMsg('Some results could not be checked yet.'));
  }, [friends]);

  const table = [{ name: name || 'You', picks: mine(), me: true }, ...friends.map((f) => ({ ...f, me: false }))]
    .map((f) => ({ ...f, ...score(f.picks, results) }))
    .sort((a, b) => b.total - a.total || b.exact - a.exact);

  const send = () => {
    if (!name.trim()) return setMsg('Type your name first.');
    const list = Object.values(predictions);
    if (!list.some((p) => p.made)) return setMsg('Save a prediction on an upcoming match first.');
    setMsg('');
    void Share.share({ message: makeCode(name.trim(), list) });
  };
  const add = () => {
    const f = readCode(pasted);
    if (!f) return setMsg('That is not a Scored league code. Paste the whole message.');
    patch({ friends: [...getState().friends.filter((x) => x.name !== f.name), f] });
    setPasted('');
    setMsg(`${f.name} added.`);
  };
  const input = { color: colors.ink, fontFamily: font.regular, fontSize: 14, padding: 14, borderRadius: 18, backgroundColor: line(0.08) } as const;
  const button = (label: string, onPress: () => void) => (
    <Press onPress={onPress}>
      <View style={{ paddingVertical: 12, borderRadius: 999, alignItems: 'center', backgroundColor: theme.accentFill }}>
        <T k="headline" style={{ color: '#fff', fontSize: 13 }}>{label}</T>
      </View>
    </Press>
  );
  return (
    <Screen back title="Friends league" subtitle="3 for the exact score, 1 for the right winner or draw">
      <Glass variant="frost" radius={26}>
        {table.map((f, i) => (
          <View key={`${f.name}${f.me}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
            <T k="num" style={{ fontSize: 20, width: 28 }}>{i + 1}</T>
            <View style={{ flex: 1 }}>
              <T k="headline" numberOfLines={1}>{f.name}{f.me ? ' (you)' : ''}</T>
              <T k="caption">{f.marked} marked, {f.exact} exact</T>
            </View>
            <T k="num" style={{ fontSize: 22 }}>{f.total}</T>
            {f.me ? null : (
              <Press onPress={() => patch({ friends: friends.filter((x) => x.name !== f.name) })} accessibilityLabel={`Remove ${f.name}`} hitSlop={8}><Trash2 size={17} color={colors.inkDim} /></Press>
            )}
          </View>
        ))}
      </Glass>
      <Section title="Send your code">
        <View style={{ gap: 10 }}>
          <TextInput value={name} onChangeText={(v) => patch({ name: v })} placeholder="Your name" placeholderTextColor={colors.inkFaint} style={input} />
          {button('Send my code', send)}
        </View>
      </Section>
      <Section title="Add a friend">
        <View style={{ gap: 10 }}>
          <TextInput value={pasted} onChangeText={setPasted} placeholder="Paste their message here" placeholderTextColor={colors.inkFaint} style={input} multiline={false} autoCorrect={false} autoCapitalize="none" />
          {button('Add', add)}
        </View>
      </Section>
      {msg ? <T k="caption" style={{ marginTop: 10, textAlign: 'center', color: colors.warn }}>{msg}</T> : null}
      <T k="caption" style={{ marginTop: 14, marginHorizontal: 4 }}>There is no server, so send a fresh code after new predictions. It is a league between friends who trust each other: a code is not tamper-proof.</T>
    </Screen>
  );
}
