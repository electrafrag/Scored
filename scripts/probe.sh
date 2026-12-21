#!/usr/bin/env bash
# Probes free ESPN endpoints so the app is written against real responses.
mkdir -p probe
g() { # name url
  code=$(curl -s -o "probe/$1.json" -w "%{http_code}" -A "Mozilla/5.0" "$2")
  echo "$1 $code $(wc -c < probe/$1.json) $2"
}
S=https://site.api.espn.com/apis
W=https://site.web.api.espn.com/apis
g standings "$S/v2/sports/soccer/eng.1/standings"
g teams "$S/site/v2/sports/soccer/eng.1/teams"
g team "$S/site/v2/sports/soccer/eng.1/teams/363"
g roster "$S/site/v2/sports/soccer/eng.1/teams/363/roster"
g schedule "$S/site/v2/sports/soccer/eng.1/teams/363/schedule"
g teamstats "$S/site/v2/sports/soccer/eng.1/teams/363/statistics"
g leaders "$S/site/v2/sports/soccer/eng.1/leaders"
g leaders2 "$W/site/v2/sports/soccer/eng.1/leaders"
g scorers "$W/common/v3/sports/soccer/eng.1/leaders"
g search "$W/common/v3/search?query=salah&limit=10&type=player"
g searchteam "$W/common/v3/search?query=arsenal&limit=10&type=team"
ID=$(python3 - <<'PY'
import json
try:
    r=json.load(open('probe/roster.json'))
    a=r.get('athletes') or []
    print((a[0].get('items',[a[0]])[0] if isinstance(a[0],dict) and 'items' in a[0] else a[0]).get('id',''))
except Exception as e: print('')
PY
)
echo "athlete id: $ID"
if [ -n "$ID" ]; then
  g athlete "$W/common/v3/sports/soccer/athletes/$ID"
  g overview "$W/common/v3/sports/soccer/athletes/$ID/overview"
  g stats "$W/common/v3/sports/soccer/athletes/$ID/stats"
  g gamelog "$W/common/v3/sports/soccer/athletes/$ID/gamelog"
  g bio "$W/common/v3/sports/soccer/athletes/$ID/bio"
  g transactions "$S/site/v2/sports/soccer/athletes/$ID"
fi
g injuries "$S/site/v2/sports/soccer/eng.1/injuries"
g transfers "$S/site/v2/sports/soccer/eng.1/transactions"
g scoreboard "$S/site/v2/sports/soccer/eng.1/scoreboard"
python3 - <<'PY'
import json,glob
for f in sorted(glob.glob('probe/*.json')):
    try:
        j=json.load(open(f)); k=list(j.keys())[:12] if isinstance(j,dict) else type(j).__name__
    except Exception as e: k='not json'
    print(f,k)
PY
python3 scripts/shape.py roster schedule overview stats gamelog search
python3 - <<'PY'
import json
j=json.load(open('probe/standings.json'))
e=j['children'][0]['standings']['entries'][0]
print('STANDINGS_STATS',json.dumps(e['stats'])[:2500]); print('LOGO',json.dumps(e['team']['logos'])[:300])
PY
(cd scripts && cd .. && PYTHONPATH=scripts python3 scripts/shape2.py)
