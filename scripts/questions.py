"""Builds assets/scorium.json from public databases. Run: python3 scripts/questions.py <folder with the clones>

Clones needed: jfjelstul/worldcup (CC BY-SA 4.0), f1db/f1db (CC BY 4.0), martj42/international_results (CC0),
jfjelstul/englishfootball (CC BY-SA 4.0), NocturneBear/NBA-Data-2010-2024.
Points are a judgement of obscurity worked out from how often a name appears in the data, not from players.
"""
import csv, glob, json, os, re, sys, unicodedata, zlib
from collections import Counter, defaultdict
import yaml

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trivia

D = sys.argv[1]
SPORTS = ['football', 'basketball', 'f1', 'motogp', 'tennis']
RANGE = [(6, 19), (23, 44), (46, 69), (71, 89), (91, 99)]  # easiest to rarest

def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()
    return ' '.join(re.sub('[^a-z0-9 ]+', ' ', s.replace('ø', 'o').replace('ł', 'l')).split())

def read(path):
    with open(os.path.join(D, path), encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))

def load(path):
    with open(path, encoding='utf-8') as f:
        return yaml.load(f, Loader=getattr(yaml, 'CSafeLoader', yaml.SafeLoader))

# the share of each large category that is kept, in percent
KEEP = {'f1win': 35, 'f1car': 6, 'f1podium': 22, 'f1venue': 6, 'f1points': 12, 'f1pole': 15, 'wcshirt': 35, 'wckeeper': 25,
        'intrival': 40, 'wcrival': 40, 'nbatop': 30, 'nbaleader': 50}

names, index, questions, seen = [], {}, [], set()

def ref(name, aliases=()):
    key = (name, tuple(aliases))
    if key not in index:
        index[key] = len(names)
        names.append([name, *aliases] if aliases else name)
    return index[key]

def points(name, level):
    lo, hi = RANGE[level]
    v = lo + zlib.crc32(name.encode()) % (hi - lo + 1)
    return v + 1 if v % 5 == 0 else v

def add(sport, topic, text, answers, fame=None, level=None):
    """answers: names, or (name, aliases). `fame` ranks them: the best known score the least."""
    items = {}
    for a in answers:
        name, alias = a if isinstance(a, tuple) else (a, ())
        if name: items[name] = alias
    if not items or text in seen: return
    if zlib.crc32(text.encode()) % 100 >= KEEP.get(topic, 100): return  # no one category may flood the bank
    seen.add(text)
    out = []
    ordered = sorted(items, key=lambda n: (-(fame or Counter())[n], n))
    for i, n in enumerate(ordered):
        if level is not None: lv = level
        elif len(ordered) == 1: lv = 2
        else: lv = min(4, int(i / len(ordered) * 5))
        out.append([ref(n, items[n]), points(n, lv)])
    if len(out) > 1 and level is None:
        out[-1][1] = 100
    questions.append([SPORTS.index(sport), topic, text, out])

# ---------------------------------------------------------------- hand written
for topic, sport, block, ask in [('nickclub', 'football', trivia.CLUBS, 'Which club is nicknamed'), ('nicknation', 'football', trivia.NATIONS, 'Which national team is nicknamed'),
                                 ('nickplayer', 'football', trivia.PLAYERS, 'Which footballer is known as'), ('nickf1', 'f1', trivia.F1, 'Which driver is known as'),
                                 ('nickgp', 'motogp', trivia.MOTO, 'Which rider is known as'), ('nicknba', 'basketball', trivia.NBA, 'Which NBA player is known as')]:
    for i, row in enumerate(block.splitlines()):
        nick, answer = row.split('=')
        name, *alias = answer.split('|')
        add(sport, topic, f'{ask} "{nick}"?', [(name, tuple(alias))], level=min(3, i * 4 // max(1, len(block.splitlines()))))
for sport, text, answer, level in trivia.FACTS:
    name, *alias = answer.split('|')
    add(sport, 'fact', text, [(name, tuple(alias))], level=level)

# ---------------------------------------------------------------- World Cups
ALIASES = {'United States': ('USA', 'US', 'America'), 'South Korea': ('Korea',), 'Ivory Coast': ('Cote d Ivoire',), 'West Germany': ('Germany',), 'Netherlands': ('Holland',),
           'Republic of Ireland': ('Ireland',), 'Czech Republic': ('Czechia', 'Czech'), 'Soviet Union': ('USSR',), 'DR Congo': ('Congo',), 'Turkey': ('Turkiye',)}
nation = lambda n: (n, ALIASES.get(n, ()))

def person(r):
    given, family = r['given_name'], r['family_name']
    if given in ('not applicable', ''): return family
    return f'{given} {family}'

tour = {r['tournament_id']: r for r in read('worldcup/data-csv/tournaments.csv')}
def cup(t):
    women = 'Women' in tour[t]['tournament_name']
    return ("Women's World Cup" if women else 'World Cup'), tour[t]['year']

matches = read('worldcup/data-csv/matches.csv')
goals = read('worldcup/data-csv/goals.csv')
squads = read('worldcup/data-csv/squads.csv')
apps = read('worldcup/data-csv/player_appearances.csv')
fame = Counter()
for r in apps: fame[person(r)] += 1
for r in goals: fame[person(r)] += 3
teamfame = Counter()
for r in matches:
    for side in ('home_team_name', 'away_team_name'): teamfame[r[side]] += 1

finals = {m['tournament_id']: m for m in matches if m['stage_name'] == 'final'}
for t, m in finals.items():
    w, y = cup(t)
    add('football', 'wchost', f'Which city hosted the {y} {w} final?', [m['city_name']], level=2 if int(y) > 1990 else 3)
    add('football', 'wcstadium', f'Which stadium staged the {y} {w} final?', [m['stadium_name']], level=3)
    add('football', 'wcfinal', f'A team that played in the {y} {w} final', [nation(m['home_team_name']), nation(m['away_team_name'])], teamfame)
    add('football', 'wcfinalist', f'A player who played in the {y} {w} final', [person(r) for r in apps if r['match_id'] == m['match_id']], fame)
    add('football', 'wcfinalgoal', f'A scorer in the {y} {w} final', [person(r) for r in goals if r['match_id'] == m['match_id'] and r['own_goal'] == '0'], fame)

by_t = defaultdict(list)
for m in matches: by_t[m['tournament_id']].append(m)
for t, ms in by_t.items():
    w, y = cup(t)
    cities = Counter(m['city_name'] for m in ms)
    add('football', 'wccity', f'A city that staged a match at the {y} {w}', cities, cities)
    add('football', 'wcground', f'A stadium used at the {y} {w}', Counter(m['stadium_name'] for m in ms), Counter(m['stadium_name'] for m in ms))
    teams = sorted({m[s] for m in ms for s in ('home_team_name', 'away_team_name')})
    add('football', 'wcteams', f'A team that played at the {y} {w}', [nation(n) for n in teams], teamfame)
    for stage, label in (('quarter-finals', 'quarter-final'), ('semi-finals', 'semi-final'), ('round of 16', 'round of 16 match')):
        played = sorted({m[s] for m in ms if m['stage_name'] == stage for s in ('home_team_name', 'away_team_name')})
        if played: add('football', 'wcstage', f'A team that played a {label} at the {y} {w}', [nation(n) for n in played], teamfame)
    for team in teams:
        mine = [m for m in ms if team in (m['home_team_name'], m['away_team_name'])]
        rivals = [m['away_team_name'] if m['home_team_name'] == team else m['home_team_name'] for m in mine]
        add('football', 'wcrival', f'A team {team} faced at the {y} {w}', [nation(n) for n in rivals], teamfame)

for r in read('worldcup/data-csv/award_winners.csv'):
    w, y = cup(r['tournament_id'])
    add('football', 'wcaward', f"Who won the {r['award_name']} at the {y} {w}?", [person(x) for x in read('worldcup/data-csv/award_winners.csv') if (x['tournament_id'], x['award_id']) == (r['tournament_id'], r['award_id'])], fame, level=2 if int(y) > 1994 else 3)

squad = defaultdict(list)
for r in squads: squad[(r['tournament_id'], r['team_name'])].append(r)
scored = defaultdict(list)
for r in goals:
    if r['own_goal'] == '0': scored[(r['tournament_id'], r['player_team_name'])].append(person(r))
for (t, team), rows in squad.items():
    w, y = cup(t)
    add('football', 'wcsquad', f"A player in {team}'s squad at the {y} {w}", [person(r) for r in rows], fame)
    if scored[(t, team)]:
        add('football', 'wcgoal', f'A player who scored for {team} at the {y} {w}', scored[(t, team)], fame)
    keepers = [person(r) for r in rows if r['position_name'] == 'goal keeper']
    if teamfame[team] >= 20: add('football', 'wckeeper', f"A goalkeeper in {team}'s squad at the {y} {w}", keepers, fame)
    for r in rows:
        if r['shirt_number'] in ('9', '10') and teamfame[team] >= 18:
            add('football', 'wcshirt', f"Who wore number {r['shirt_number']} for {team} at the {y} {w}?", [person(r)], level=1 if fame[person(r)] > 15 else 3 if fame[person(r)] > 6 else 4)

# ---------------------------------------------------------------- continental cups (finals tournaments only)
results = read('international_results/results.csv')
scorers = read('international_results/goalscorers.csv')
caps = Counter(r['scorer'] for r in scorers)
CUPS = {'UEFA Euro': ('Euro', 1960), 'Copa América': ('Copa America', 1993), 'African Cup of Nations': ('Africa Cup of Nations', 1998), 'AFC Asian Cup': ('Asian Cup', 1996)}
natfame = Counter()
for r in results: natfame[r['home_team']] += 1; natfame[r['away_team']] += 1
editions = defaultdict(list)
for r in results:
    if r['tournament'] in CUPS and r['home_score'] not in ('', 'NA'):
        y = int(r['date'][:4])
        # Euro 2020 was played in 2021; Africa Cup of Nations 2023 in early 2024
        if r['tournament'] == 'UEFA Euro' and y == 2021: y = 2020
        if r['tournament'] == 'African Cup of Nations' and y == 2024: y = 2023
        # the newest editions may be only partly in the data, so their 'last match' is not the final
        if CUPS[r['tournament']][1] <= y < 2025: editions[(r['tournament'], y)].append(r)
goals_in = defaultdict(list)
for r in scorers: goals_in[(r['date'], r['home_team'], r['away_team'])].append(r)
for (name, y), ms in sorted(editions.items()):
    if len(ms) < 12: continue
    label = CUPS[name][0]
    ms.sort(key=lambda r: r['date'])
    if y < 1992:  # the data uses today's names
        ms = [{**r, **{k: 'Soviet Union' for k in ('home_team', 'away_team') if r[k] == 'Russia'}, **{k: 'West Germany' for k in ('home_team', 'away_team') if r[k] == 'Germany'}} for r in ms]
    final = ms[-1]
    add('football', 'intfinalcity', f'Which city hosted the {y} {label} final?', [final['city']], level=2 if y > 2000 else 3)
    add('football', 'intfinal', f'A team that played in the {y} {label} final', [nation(final['home_team']), nation(final['away_team'])], natfame)
    cities = Counter(r['city'] for r in ms)
    add('football', 'intcity', f'A city that staged a match at the {y} {label}', cities, cities)
    teams = sorted({r[s] for r in ms for s in ('home_team', 'away_team')})
    add('football', 'intteams', f'A team that played at the {y} {label}', [nation(n) for n in teams], natfame)
    by_team = defaultdict(list)
    for r in ms:
        for g in goals_in[(r['date'], r['home_team'], r['away_team'])]:
            if g['own_goal'] == 'FALSE' and g['scorer'] not in ('', 'NA'): by_team[g['team']].append(g['scorer'])
    for team, who in by_team.items():
        add('football', 'intgoal', f'A player who scored for {team} at the {y} {label}', who, caps)
    for team in teams:
        rivals = [r['away_team'] if r['home_team'] == team else r['home_team'] for r in ms if team in (r['home_team'], r['away_team'])]
        add('football', 'intrival', f'A team {team} faced at the {y} {label}', [nation(n) for n in rivals], natfame)

# ---------------------------------------------------------------- English league
table = read('englishfootball/data-csv/standings.csv')
clubfame = Counter(r['team_name'] for r in table if r['tier'] == '1')
seasons = defaultdict(list)
for r in table: seasons[(int(r['season']), int(r['tier']))].append(r)
for (y, tier), rows in sorted(seasons.items()):
    if y < 1960 or tier > 2: continue
    span = f'{y}-{str(y + 1)[2:]}'
    top = 'Premier League' if y >= 1992 else 'First Division'
    rows.sort(key=lambda r: int(r['position']))
    if tier == 1:
        add('football', 'engtop', f'A club that finished in the top four of the {span} {top}', [r['team_name'] for r in rows[:4]], clubfame)
        add('football', 'engbottom', f'A club that finished in the bottom three of the {span} {top}', [r['team_name'] for r in rows[-3:]], clubfame)
        add('football', 'engclubs', f'A club that played in the {span} {top}', [r['team_name'] for r in rows], clubfame)
    else:
        below = 'First Division' if 1992 <= y <= 2003 else 'Second Division' if y < 1992 else 'Championship'
        add('football', 'engsecond', f'A club that finished in the top six of the {span} English {below}', [r['team_name'] for r in rows[:6]], clubfame)

# ---------------------------------------------------------------- Formula 1
F = os.path.join(D, 'f1db/src/data')
def table_of(folder):
    return {os.path.basename(p)[:-4]: load(p) for p in glob.glob(f'{F}/{folder}/*.yml')}
drivers, constructors, gps, circuits, countries = [table_of(x) for x in ('drivers', 'constructors', 'grands-prix', 'circuits', 'countries')]
races = []
for folder in sorted(glob.glob(f'{F}/seasons/*/races/*')):
    res = f'{folder}/race-results.yml'
    if not os.path.exists(res): continue
    year = int(folder.split('/')[-3])
    quali = f'{folder}/qualifying-results.yml'
    races.append((year, load(f'{folder}/race.yml'), load(res), load(quali) if os.path.exists(quali) else None))
dfame = Counter()
for _, _, res, _ in races:
    for r in res:
        dfame[drivers[r['driverId']]['name']] += 1
        if str(r['position']) in ('1', '2', '3'): dfame[drivers[r['driverId']]['name']] += 8
cfame = Counter(constructors[r['constructorId']]['name'] for _, _, res, _ in races for r in res)
gfame = Counter(gps[race['grandPrixId']]['fullName'] for _, race, _, _ in races)
winners_at, winners_for, entered, teams_in = defaultdict(list), defaultdict(list), defaultdict(list), defaultdict(list)
for year, race, res, quali in races:
    gp = gps[race['grandPrixId']]['fullName']
    by_pos = {str(r['position']): r for r in res}
    who = lambda r: drivers[r['driverId']]['name']
    old = 0 if year >= 2014 else 1 if year >= 2000 else 2 if year >= 1980 else 3
    for r in res:
        entered[year].append(who(r)); teams_in[year].append(constructors[r['constructorId']]['name'])
    if '1' in by_pos:
        first = by_pos['1']
        add('f1', 'f1win', f'Who won the {year} {gp}?', [who(r) for r in res if str(r['position']) == '1'], level=min(4, old + (0 if dfame[who(first)] > 800 else 1)))
        add('f1', 'f1car', f'Which team won the {year} {gp}?', [constructors[first['constructorId']]['name']], level=old)
        winners_at[gp].append(who(first)); winners_for[constructors[first['constructorId']]['name']].append(who(first))
        add('f1', 'f1podium', f'A driver on the podium at the {year} {gp}', [who(r) for r in res if str(r['position']) in ('1', '2', '3')], dfame)
    if year >= 1980:
        add('f1', 'f1points', f'A driver who finished in the top six of the {year} {gp}', [who(r) for r in res if str(r['position']) in '123456' and str(r['position'])], dfame)
    pole = [who(r) for r in (quali or []) if str(r['position']) == '1']
    if pole and year >= 1996: add('f1', 'f1pole', f'Who was fastest in qualifying for the {year} {gp}?', pole, level=min(4, old + 1))
    circuit = circuits[race['circuitId']]
    if norm(circuit.get('placeName') or circuit['name']) not in norm(gp): add('f1', 'f1venue', f'Which circuit hosted the {year} {gp}?', [(circuit['name'], (circuit.get('placeName') or circuit['name'],))], level=min(4, old + 1))
for gp, who in winners_at.items(): add('f1', 'f1gp', f'A driver who has won the {gp}', who, dfame)
for team, who in winners_for.items(): add('f1', 'f1for', f'A driver who won a Grand Prix for {team}', who, dfame)
for year, who in entered.items():
    add('f1', 'f1grid', f'A driver who raced in the {year} Formula 1 season', who, dfame)
    add('f1', 'f1teams', f'A team that raced in the {year} Formula 1 season', teams_in[year], cfame)
by_nation = defaultdict(list)
for d in drivers.values():
    if dfame[d['name']] >= 20: by_nation[countries[d['nationalityCountryId']]['demonym']].append(d['name'])
for demonym, who in by_nation.items():
    if demonym and len(who) >= 3: add('f1', 'f1nation', f'A {demonym} Formula 1 driver', who, dfame)
by_country = defaultdict(list)
for c in circuits.values(): by_country[countries[c['countryId']]['name']].append((c['name'], (c.get('placeName') or c['name'],)))
for country, who in by_country.items(): add('f1', 'f1track', f'A circuit in {country} that has held a Formula 1 championship race', who)

# ---------------------------------------------------------------- NBA 2010-2024
def box(files):
    for p in files:
        with open(p, encoding='utf-8-sig') as f:
            yield from csv.DictReader(f)
N = os.path.join(D, 'NBA-Data-2010-2024')
regular = sorted(glob.glob(f'{N}/regular_season_box_scores_2010_2024_part_*.csv'))
roster, total, games, big = defaultdict(Counter), Counter(), Counter(), defaultdict(Counter)
club_of = {}
for r in box(regular):
    season, team, who = r['season_year'], r['teamName'], r['personName']
    team = f"{r['teamCity']} {team}" if r.get('teamCity') else team
    pts = float(r['points'] or 0)
    if not (r['minutes'] or '').strip(): continue
    roster[(season, team)][who] += pts
    total[who] += pts; games[who] += 1
    for bar in (30, 40, 50):
        if pts >= bar: big[(season, bar)][who] += 1
NICK = lambda t: (t, (t.split()[-1],))
for (season, team), who in sorted(roster.items()):
    add('basketball', 'nbaroster', f'A player who played for the {team} in {season}', who, total)
    top = [n for n, _ in who.most_common(3)]
    add('basketball', 'nbatop', f'One of the top three scorers of the {team} in {season}', top, total)
    if top: add('basketball', 'nbaleader', f'Who scored the most points for the {team} in {season}?', top[:1], level=1 if total[top[0]] > 12000 else 2 if total[top[0]] > 7000 else 3)
for (season, bar), who in sorted(big.items()):
    add('basketball', 'nbabig', f'A player who scored {bar} or more in a regular season game in {season}', who, total)
playoffs = defaultdict(list)
for r in box([f'{N}/play_off_box_scores_2010_2024.csv']): playoffs[r['season_year']].append(r)
for season, rows in sorted(playoffs.items()):
    full = lambda r: f"{r['teamCity']} {r['teamName']}" if r.get('teamCity') else r['teamName']
    last = max(rows, key=lambda r: r['game_date'])
    pair = {full(r) for r in rows if r['gameId'] == last['gameId']}
    year = int(season[:4]) + 1
    teams = {full(r) for r in rows}
    add('basketball', 'nbaplayoff', f'A team that made the {year} NBA playoffs', [NICK(t) for t in sorted(teams)], Counter(full(r) for r in rows))
    both = defaultdict(set)
    for r in rows: both[r['gameId']].add(full(r))
    ids = {g for g, t in both.items() if t == pair}
    series = [r for r in rows if r['gameId'] in ids and (r['minutes'] or '').strip()]
    add('basketball', 'nbafinals', f'A team that played in the {year} NBA Finals', [NICK(t) for t in sorted(pair)])
    add('basketball', 'nbafinalist', f'A player who played in the {year} NBA Finals', [r['personName'] for r in series], total)
    add('basketball', 'nbafinals20', f'A player who scored 20 or more in a game of the {year} NBA Finals', [r['personName'] for r in series if float(r['points'] or 0) >= 20], total)
    for team in sorted(teams):
        add('basketball', 'nbaplayoffroster', f'A player who played for the {team} in the {year} playoffs', [r['personName'] for r in rows if full(r) == team and (r['minutes'] or '').strip()], total)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'scorium.json')
with open(out, 'w', encoding='utf-8') as f:
    json.dump({'n': names, 'q': questions}, f, ensure_ascii=False, separators=(',', ':'))
print(len(questions), 'questions', len(names), 'names', os.path.getsize(out), 'bytes')
for i, s in enumerate(SPORTS): print(s, sum(q[0] == i for q in questions))
print(Counter(q[1] for q in questions).most_common())
