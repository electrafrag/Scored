#!/usr/bin/env bash
# One-off: which team name fields the match summary carries.
cat > /tmp/names.mjs <<'JS'
const B = 'https://site.api.espn.com/apis/site/v2/sports';
const get = async (u) => (await fetch(u)).json();
for (const [feed, q] of [['basketball/nba', 'dates=20261222'], ['soccer/all', 'dates=20261223'], ['soccer/por.1', 'dates=20261222']]) {
  const sb = await get(`${B}/${feed}/scoreboard?${q}&limit=500`);
  const ev = sb.events.find((e) => /Philadelphia|Olympiacos|Viseu/.test(e.name)) ?? sb.events[0];
  const sum = await get(`${B}/${feed}/summary?event=${ev.id}`);
  for (const c of sum.header.competitions[0].competitors) {
    const s = ev.competitions[0].competitors.find((x) => x.homeAway === c.homeAway).team;
    const pick = (t) => ({ displayName: t.displayName, shortDisplayName: t.shortDisplayName, name: t.name, nickname: t.nickname, location: t.location, abbreviation: t.abbreviation });
    console.log('NAMES', feed, 'summary', JSON.stringify(pick(c.team)), 'scoreboard', JSON.stringify(pick(s)));
  }
}
JS
timeout 120 node /tmp/names.mjs
