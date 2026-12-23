#!/usr/bin/env bash
# One-off: what ESPN has for line-ups (positions, per-player stats, height, age).
cat > /tmp/l.mjs <<'JS'
const B = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const C = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';
const get = async (u) => { const r = await fetch(u.replace('http://', 'https://')); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
let ev;
for (const d of ['202612', '202611']) {
  const sb = await get(`${B}/por.1/scoreboard?dates=${d}&limit=200`);
  ev = sb.events.filter((e) => /Rio Ave/.test(e.name) && /Benfica/.test(e.name) && e.status.type.completed).pop();
  if (ev) break;
}
console.log('L event', ev?.id, ev?.name, ev?.date);
const s = await get(`${B}/por.1/summary?event=${ev.id}`);
for (const r of s.rosters) {
  console.log('L', r.homeAway, r.team.id, r.formation);
  for (const p of r.roster.filter((x) => x.starter)) console.log('L  ', p.formationPlace, p.position?.abbreviation, p.athlete.displayName, p.athlete.id, p.subbedOut ? 'out' : '');
  console.log('L entry', JSON.stringify(r.roster[1]).slice(0, 1500));
  const t = await get(`${B}/por.1/teams/${r.team.id}/roster`);
  const list = (t.athletes ?? []).flatMap((a) => a.items ?? [a]);
  const have = (k) => list.filter((a) => a[k] != null && a[k] !== '').length;
  console.log('L squad', list.length, 'age', have('age'), 'height', have('height'), 'nation', have('citizenship'), 'flag', have('flag'), 'headshot', have('headshot'));
  console.log('L athlete', JSON.stringify({ ...list[0], statistics: undefined, links: undefined }).slice(0, 900));
  const starter = r.roster.find((x) => x.starter && x.position?.abbreviation !== 'G');
  try {
    const st = await get(`${C}/por.1/events/${ev.id}/competitions/${ev.id}/competitors/${r.team.id}/roster/${starter.athlete.id}/statistics/0`);
    console.log('L core', st.splits.categories.map((c) => c.name + ': ' + c.stats.map((x) => x.name + '=' + x.value).join(',')).join(' | '));
  } catch (e) { console.log('L core failed', e.message); }
}
JS
timeout 150 node /tmp/l.mjs
