/** Career honours from Wikipedia (CC BY-SA), so retired players and drivers have a profile too. */
import { getJson } from './http';
import { WIKI_UA } from './photos';

const API = 'https://en.wikipedia.org/w/api.php?format=json&origin=*';
// Wikimedia answers 403 to Android's default library User-Agent, so both headers must name the app
const UA = { headers: { 'Api-User-Agent': WIKI_UA, 'User-Agent': WIKI_UA } };
const SPORTSPERSON = /football|soccer|basketball|tennis|racing|driver|rider|motorcycl|volleyball|athlete|coach|manager/i;

export type Person = { title: string; about: string; photo?: string };
export type Legend = { title: string; about: string; summary: string; photo?: string; facts: [string, string][]; honours: { heading: string; items: string[] }[]; clubs: Club[]; url: string };
export type Club = { years: string; team: string; apps?: string; goals?: string };

export async function findPeople(q: string): Promise<Person[]> {
  const r = await getJson(`${API}&action=query&generator=search&gsrlimit=8&gsrsearch=${encodeURIComponent(q)}&prop=description|pageimages&piprop=thumbnail&pithumbsize=200`, UA);
  // Wikipedia reports refusals inside a normal reply; say so instead of "nobody found"
  if (r?.error) throw new Error(`Wikipedia could not search right now (${r.error.code}). Try again.`);
  return Object.values<any>(r?.query?.pages ?? {})
    .filter((p) => SPORTSPERSON.test(p.description ?? ''))
    .sort((a, b) => a.index - b.index)
    .map((p) => ({ title: p.title, about: p.description, photo: p.thumbnail?.source }));
}

/** The article title for a name, trying three ways before giving up. */
export async function findTitle(name: string): Promise<string | undefined> {
  const direct = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.trim().replace(/ /g, '_'))}`, UA).catch(() => null);
  if (direct?.type === 'standard' && SPORTSPERSON.test(direct.description ?? '')) return direct.title;
  const found = (await findPeople(name))[0] ?? (await findPeople(`${name} footballer`))[0];
  return found?.title;
}

/** Wiki markup to plain words. */
export function plain(s: string): string {
  let t = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<br\s*\/?>/gi, ', ');
  t = t.replace(/\{\{(?:nbafy|nbay|nfly|fy|by|wcy|F1|F1GP|wtcy|euroleagueyear)\s*\|\s*(\d{4})[^{}]*\}\}/gi, '$1');
  t = t.replace(/\{\{(?:n×|nx)\s*\|\s*(\d+)[^{}]*\}\}/gi, '$1×').replace(/\{\{(?:nowrap|small|sort)\s*\|([^{}]*)\}\}/gi, '$1').replace(/\{\{(?:ndash|snd|spaced ndash)\}\}/gi, ' – ');
  for (let i = 0; i < 4; i++) t = t.replace(/\{\{[^{}]*\}\}/g, '');
  t = t.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1');
  return t.replace(/\[https?:\S+ ([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\(\s*[,–-]?\s*\)/g, '').replace(/\s+/g, ' ').trim();
}

const FACTS: [RegExp, string][] = [
  [/^championships$/i, 'World championships'], [/^wins$/i, 'Wins'], [/^podiums$/i, 'Podiums'], [/^poles$/i, 'Pole positions'],
  [/^singlestitles$/i, 'Singles titles'], [/^doublestitles$/i, 'Doubles titles'], [/^highestsinglesranking$/i, 'Best ranking'],
  [/^australianopenresult$/i, 'Australian Open'], [/^frenchopenresult$/i, 'French Open'], [/^wimbledonresult$/i, 'Wimbledon'], [/^usopenresult$/i, 'US Open'],
  [/^(position)$/i, 'Position'], [/^birth_date$/i, 'Born'], [/^totalcaps$/i, 'Caps'],
];

export async function legend(title: string): Promise<Legend> {
  const enc = encodeURIComponent(title);
  const [sum, parsed] = await Promise.all([
    getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, UA),
    getJson(`${API}&action=parse&page=${enc}&prop=wikitext&redirects=1`, UA, 25000),
  ]);
  const text: string = parsed?.parse?.wikitext?.['*'] ?? '';
  const facts: [string, string][] = [];
  const honours: Legend['honours'] = [];

  // the infobox: one "| key = value" per line, lists continue on the following lines
  const box = new Map<string, string>();
  let key = '';
  for (const line of text.split('\n')) {
    if (/^==/.test(line)) break;
    const m = /^\s*\|\s*([\w ]+?)\s*=\s*(.*)$/.exec(line);
    if (m) { key = m[1]; box.set(key.toLowerCase(), m[2]); }
    else if (key && /^\s*\*/.test(line)) box.set(key.toLowerCase(), `${box.get(key.toLowerCase())}\n${line}`);
  }
  for (const [re, label] of FACTS) {
    for (const [k, v] of box) {
      if (!re.test(k)) continue;
      const value = k === 'birth_date' ? (/\|(\d{4})\|(\d{1,2})\|(\d{1,2})/.exec(v)?.slice(1).join('-') ?? plain(v)) : plain(v);
      if (value && !facts.some((f) => f[0] === label)) facts.push([label, value]);
    }
  }
  const height = box.get('height');
  if (height) {
    const m = /\bm\s*=\s*([12](?:\.\d+)?)/.exec(height) ?? /\b([12]\.\d{2})\s*m\b/.exec(height);
    const value = m ? `${Number(m[1]).toFixed(2)} m` : plain(height);
    if (value) facts.push(['Height', value]);
  }
  const clubs: Club[] = [];
  for (let n = 1; n <= 30; n++) {
    const years = plain(box.get(`years${n}`) ?? '');
    const team = plain(box.get(`clubs${n}`) ?? box.get(`team${n}`) ?? '');
    if (!years || !team) continue;
    clubs.push({ years, team, apps: plain(box.get(`caps${n}`) ?? '') || undefined, goals: plain(box.get(`goals${n}`) ?? '') || undefined });
  }
  const highlights = (box.get('highlights') ?? '').split('\n').map((l) => plain(l.replace(/^\s*\*+/, ''))).filter((l) => l.length > 2);
  if (highlights.length) honours.push({ heading: 'Career highlights', items: highlights });

  // the honours section and its sub-headings
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^==+\s*(Honou?rs|Awards and honou?rs|Honou?rs and awards|Achievements|Awards)\b.*==+\s*$/i.test(l));
  if (at >= 0) {
    const level = /^=+/.exec(lines[at])![0].length;
    let heading = 'Honours';
    let items: string[] = [];
    const push = () => { if (items.length) honours.push({ heading, items }); items = []; };
    for (const line of lines.slice(at + 1)) {
      const h = /^(=+)\s*(.*?)\s*=+\s*$/.exec(line);
      if (h && h[1].length <= level) break;
      const sub = h ? h[2] : /^;\s*(.*)$/.exec(line)?.[1] ?? /^'''(.+?)'''\s*$/.exec(line)?.[1];
      if (sub) { push(); heading = plain(sub); continue; }
      if (/^\*/.test(line)) { const item = plain(line.replace(/^\*+:?/, '')); if (item.length > 2) items.push(item); }
    }
    push();
  }
  return { title: sum?.title ?? title, about: sum?.description ?? '', summary: sum?.extract ?? '', photo: sum?.thumbnail?.source, facts, honours, clubs, url: sum?.content_urls?.mobile?.page ?? `https://en.wikipedia.org/wiki/${enc}` };
}

const HEADLINE: Record<string, string> = { 'World championships': 'World titles', Wins: 'Wins', Podiums: 'Podiums', 'Pole positions': 'Poles', 'Singles titles': 'Singles titles', 'Doubles titles': 'Doubles titles', 'Best ranking': 'Best ranking', Caps: 'Caps', Height: 'Height' };

/** The figures worth showing large. Only the leading number of an article's field is used; anything else is left to the list. */
export function headline(facts: [string, string][]): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  for (const [label, text] of facts) {
    const name = HEADLINE[label];
    if (!name) continue;
    const value = label === 'Height' ? /^\d\.\d{2} m/.exec(text)?.[0] : label === 'Best ranking' ? /^(?:World )?No\.?\s*(\d+)/i.exec(text)?.[1] : /^(\d{1,4})(?![\d.,\/-])/.exec(text)?.[1];
    if (value) out.push({ label: name, value: label === 'Best ranking' ? `No. ${value}` : value });
  }
  return out.slice(0, 6);
}
