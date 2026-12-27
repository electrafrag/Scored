"""Builds assets/circuits.json (F1 track maps, facts and records) from a clone of f1db/f1db (CC BY 4.0).
Run: python3 scripts/circuits.py <folder holding the f1db clone>
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict
import yaml

F = os.path.join(sys.argv[1], 'f1db/src')
def load(p):
    with open(p, encoding='utf-8') as f:
        return yaml.load(f, Loader=getattr(yaml, 'CSafeLoader', yaml.SafeLoader))
def table(name):
    return {os.path.basename(p)[:-4]: load(p) for p in glob.glob(f'{F}/data/{name}/*.yml')}
drivers, circuits = table('drivers'), table('circuits')
who = lambda r: drivers[r['driverId']]['name']

def seconds(t):
    try:
        m, _, s = str(t).rpartition(':')
        return int(m or 0) * 60 + float(s)
    except ValueError:
        return None

races, layouts = {}, {}
by_circuit = defaultdict(lambda: {'winners': [], 'poles': Counter(), 'wins': Counter(), 'laps': {}, 'quali': {}, 'held': 0})
for folder in sorted(glob.glob(f'{F}/data/seasons/*/races/*')):
    year = int(folder.split('/')[-3])
    race = load(f'{folder}/race.yml')
    circuit, layout = race['circuitId'], race.get('circuitLayoutId')
    races[f"{year}/{race['round']}"] = [circuit, layout, race.get('laps') or race.get('scheduledLaps'), race.get('courseLength'), race.get('turns')]
    path = f'{F}/assets/circuits/white/{layout}.svg'
    if layout not in layouts and os.path.exists(path):
        svg = open(path, encoding='utf-8').read()
        box = re.search(r'viewBox="([^"]+)"', svg)
        size = re.search(r'<svg[^>]*?width="(\d+)"[^>]*?height="(\d+)"', svg)
        layouts[layout] = [box.group(1) if box else f'0 0 {size.group(1)} {size.group(2)}', ' '.join(re.findall(r'\sd="([^"]+)"', svg))]
    def rows(name):
        p = f'{folder}/{name}.yml'
        return (load(p) or []) if os.path.exists(p) else []
    result = rows('race-results')
    if not result: continue
    c = by_circuit[circuit]
    c['held'] += 1
    for r in result:
        if str(r['position']) == '1':
            c['winners'].append([year, who(r)])
            c['wins'][who(r)] += 1
            break
    for r in rows('qualifying-results'):
        if str(r['position']) == '1':
            c['poles'][who(r)] += 1
            break
    # records belong to one layout: a time on a different shape of track does not compare
    for key, source, fields in (('laps', 'fastest-laps', ('time',)), ('quali', 'qualifying-results', ('time', 'q1', 'q2', 'q3'))):
        for r in rows(source):
            for field in fields:
                t = seconds(r.get(field)) if r.get(field) else None
                if t and (layout not in c[key] or t < c[key][layout][0]):
                    c[key][layout] = [t, str(r[field]), who(r), year]

def top(counter):
    if not counter: return None
    best = max(counter.values())
    return [best, sorted(n for n, v in counter.items() if v == best)[:3]]

out = {'races': races, 'layouts': layouts, 'circuits': {}}
for key, info in circuits.items():
    c = by_circuit.get(key)
    used = [v for v in races.values() if v[0] == key]
    if not used: continue
    out['circuits'][key] = {
        'name': info.get('fullName') or info['name'], 'place': info.get('placeName'), 'type': info.get('type'), 'direction': info.get('direction'),
        'held': c['held'] if c else 0, 'first': c['winners'][0][0] if c and c['winners'] else None,
        'wins': top(c['wins']) if c else None, 'poles': top(c['poles']) if c else None,
        'winners': c['winners'][-6:][::-1] if c else [],
        'lap': {k: v[1:] for k, v in c['laps'].items()} if c else {}, 'quali': {k: v[1:] for k, v in c['quali'].items()} if c else {},
    }
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'circuits.json')
json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out['circuits']), 'circuits', len(layouts), 'layouts', len(races), 'races', os.path.getsize(path), 'bytes')
for k in ('melbourne', 'monaco', 'silverstone'):
    c = out['circuits'][k]; print(k, c['held'], c['first'], c['wins'], c['poles'], c['lap'].get(sorted(c['lap'])[-1]), c['winners'][:2])
