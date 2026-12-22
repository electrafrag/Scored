#!/usr/bin/env bash
mkdir -p probe
g() { code=$(curl -s --compressed -o "probe/$1.json" -w "%{http_code}" -A "Mozilla/5.0" "$2"); echo "RESULT $1 $code $(wc -c < probe/$1.json) $2"; }
W=https://site.web.api.espn.com/apis; S=https://site.api.espn.com/apis; C=https://sports.core.api.espn.com/v2
g sb1 "$S/site/v2/sports/soccer/esp.1/scoreboard?dates=20251201-20260112&limit=300"
g sb2 "$S/site/v2/sports/soccer/esp.1/scoreboard?dates=20251201-20260112"
g sb3 "$S/site/v2/sports/soccer/esp.1/scoreboard?dates=20251201-20251215"
g sb4 "$S/site/v2/sports/soccer/esp.1/scoreboard?dates=20251201-20260112&limit=100"
g byath "$W/common/v3/sports/soccer/eng.1/statistics/byathlete?region=us&lang=en&contentorigin=espn&isqualified=true&page=1&limit=25&sort=offensive.totalGoals:desc"
g byath2 "$W/common/v3/sports/soccer/eng.1/statistics/byathlete?limit=25&sort=offensive.totalGoals:desc"
g byteam "$W/common/v3/sports/soccer/eng.1/statistics/byteam?limit=25"
g leaders "$C/sports/soccer/leagues/eng.1/seasons/2026/types/1/leaders"
g leaders0 "$C/sports/soccer/leagues/eng.1/seasons/2026/types/1/leaders?lang=en&region=us"
g athstats "$C/sports/soccer/leagues/eng.1/seasons/2026/athletes/253989/statistics/0"
python3 - <<'PY'
import json
from pathlib import Path
def trim(o,d=0):
    if isinstance(o,dict): return {k:trim(v,d+1) for k,v in list(o.items())[:25]} if d<7 else '{..}'
    if isinstance(o,list): return [trim(x,d+1) for x in o[:2]]+(['+%d'%(len(o)-2)] if len(o)>2 else [])
    return o[:60] if isinstance(o,str) else o
for n in ['sb1','byath','byath2','byteam','leaders','athstats']:
    try: j=json.load(open(f'probe/{n}.json')); print('SHAPE',n,json.dumps(trim(j),separators=(',',':'))[:2600])
    except Exception as e: print('SHAPE',n,'ERR',e, open(f'probe/{n}.json').read()[:200])
PY
