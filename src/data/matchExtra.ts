/** Everything else ESPN's match summary may carry. Each part is left empty when ESPN does not send it. */
export type Side = 'home' | 'away';
export type TimelineEvent = { minute: string; kind: 'goal' | 'own-goal' | 'penalty' | 'missed' | 'yellow' | 'red' | 'sub' | 'mark'; side: Side; player: string; other?: string; playerId?: string; otherId?: string; detail: string };
export type FormGame = { result: string; score: string; opp: string; oppLogo?: string; date: string };
export type Price = { provider: string; home?: number; draw?: number; away?: number; line?: number; over?: number; under?: number; spread?: string; spreadHome?: number; spreadAway?: number };
export type Extra = {
  timeline: TimelineEvent[];
  referee?: string;
  attendance?: number;
  city?: string;
  broadcasts: string[];
  form: { home: FormGame[]; away: FormGame[] };
  meetings: { date: string; home: string; away: string; score: string; competition: string }[];
  /** `x` and `y` are where it happened (100, 50 is the goal being attacked); `shootout` marks kicks after extra time. */
  commentary: { minute: string; text: string; x?: number; y?: number; shootout?: boolean }[];
  prices: Price[];
};

const minuteOf = (d: any): string => d?.clock?.displayValue ?? d?.time?.displayValue ?? '';

function timeline(root: any, homeId: string): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  for (const d of root.keyEvents ?? []) {
    const type: string = d.type?.text ?? '';
    const text: string = d.text ?? '';
    const who = (d.participants ?? d.athletesInvolved ?? []).map((p: any) => p.athlete ?? p);
    let kind: TimelineEvent['kind'] | null = null;
    if (/substitution/i.test(type)) kind = 'sub';
    else if (/own goal/i.test(type)) kind = 'own-goal';
    else if (/penalty.*(miss|saved)/i.test(type)) kind = 'missed';
    else if (d.scoringPlay) kind = /penalty/i.test(type) ? 'penalty' : 'goal';
    else if (/yellow/i.test(type)) kind = 'yellow';
    else if (/red card/i.test(type)) kind = 'red';
    else if (/halftime|half time|end regular|full time|kickoff|start 2nd|start extra/i.test(type)) kind = 'mark';
    if (!kind) continue;
    let player: string = who[0]?.displayName ?? '';
    let other: string | undefined = who[1]?.displayName;
    // ESPN's sentence is the surest record of who replaced whom
    const swap = kind === 'sub' ? text.match(/\.\s*(.+?) replaces (.+?)(?: because .*)?\.?$/i) : null;
    let ids = [who[0]?.id, who[1]?.id];
    if (swap) {
      if (other === swap[1]) ids = [ids[1], ids[0]];
      player = swap[1];
      other = swap[2];
    }
    out.push({ minute: minuteOf(d), kind, side: String(d.team?.id ?? '') === homeId ? 'home' : 'away', player, other, playerId: ids[0] ? String(ids[0]) : undefined, otherId: ids[1] ? String(ids[1]) : undefined, detail: type });
  }
  return out;
}

const formGame = (e: any): FormGame => ({
  result: e.gameResult ?? '',
  score: e.score ?? '',
  opp: e.opponent?.displayName ?? '',
  oppLogo: e.opponentLogo ?? e.opponent?.logo,
  date: e.gameDate ?? '',
});

function decimal(v: any): number | undefined {
  const n = Number(typeof v === 'object' && v ? v.american ?? v.value : v);
  if (!Number.isFinite(n) || Math.abs(n) < 100) return undefined;
  return Math.round((n > 0 ? 1 + n / 100 : 1 + 100 / -n) * 100) / 100;
}

function prices(root: any): Price[] {
  const seen = new Map<string, Price>();
  for (const o of [...(root.pickcenter ?? []), ...(root.odds ?? [])]) {
    if (!o) continue;
    const p: Price = {
      provider: o.provider?.name ?? 'Bookmaker',
      home: decimal(o.homeTeamOdds?.moneyLine),
      draw: decimal(o.drawOdds?.moneyLine),
      away: decimal(o.awayTeamOdds?.moneyLine),
      line: Number(o.overUnder) || undefined,
      over: decimal(o.overOdds),
      under: decimal(o.underOdds),
      spread: o.details || undefined,
      spreadHome: decimal(o.homeTeamOdds?.spreadOdds),
      spreadAway: decimal(o.awayTeamOdds?.spreadOdds),
    };
    if ((p.home || p.away || p.line || p.spread) && !seen.has(p.provider)) seen.set(p.provider, p);
  }
  return [...seen.values()];
}

export function parseExtra(root: any, homeId: string): Extra {
  const form = { home: [] as FormGame[], away: [] as FormGame[] };
  for (const t of root.lastFiveGames ?? root.boxscore?.form ?? []) {
    form[String(t.team?.id) === homeId ? 'home' : 'away'] = (t.events ?? []).map(formGame);
  }
  const meetings: Extra['meetings'] = [];
  const h2h = root.headToHeadGames?.[0];
  for (const e of h2h?.events ?? []) {
    const us = h2h.team?.displayName ?? '';
    const them = e.opponent?.displayName ?? '';
    const atHome = e.atVs === 'vs';
    const score = e.homeTeamScore != null && e.awayTeamScore != null ? `${e.homeTeamScore}-${e.awayTeamScore}` : e.score ?? '';
    meetings.push({ date: e.gameDate ?? '', home: atHome ? us : them, away: atHome ? them : us, score, competition: e.leagueName ?? e.competitionName ?? '' });
  }
  const g = root.gameInfo ?? {};
  return {
    timeline: timeline(root, homeId),
    referee: g.officials?.[0]?.displayName ?? g.officials?.[0]?.fullName,
    attendance: Number(g.attendance) || undefined,
    city: [g.venue?.address?.city, g.venue?.address?.country].filter(Boolean).join(', ') || undefined,
    broadcasts: [...new Set<string>((root.broadcasts ?? []).map((b: any) => b.media?.shortName ?? b.station).filter(Boolean))],
    form,
    meetings,
    commentary: (root.commentary ?? []).map((c: any) => {
      const p = c.play;
      const placed = typeof p?.fieldPositionX === 'number' && typeof p.fieldPositionY === 'number';
      return { minute: c.time?.displayValue ?? '', text: c.text ?? '', ...(placed ? { x: p.fieldPositionX, y: p.fieldPositionY } : {}), ...(p?.shootout || p?.period?.number === 5 ? { shootout: true } : {}) };
    }).filter((c: any) => c.text).reverse(),
    prices: prices(root),
  };
}
