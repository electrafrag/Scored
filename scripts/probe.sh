#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ScoredApp/1.0 (probe)','Accept-Encoding':'gzip'}),timeout=25)
        b=r.read()
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        return r.status, json.loads(b)
    except Exception as e: return str(e)[:60], None
def j_(o,n=700): return json.dumps(o,separators=(',',':'))[:n]
S='https://site.api.espn.com/apis/site/v2/sports'
for g in ['eng.1','eng.fa','uefa.champions','gre.1','basketball:nba']:
    base=f'{S}/basketball/nba' if g.startswith('basketball') else f'{S}/soccer/{g}'
    s,j=get(f'{base}/scoreboard'); l=((j or {}).get('leagues') or [{}])[0]
    cal=l.get('calendar') or []
    print('CAL',g,s,l.get('calendarType'),l.get('calendarIsWhitelist'),len(cal),j_(cal[:3],500),'...',j_(cal[-2:],200))
s,j=get(f'{S}/soccer/all/teams/364'); t=(j or {}).get('team',{})
print('TEAMALL',s,sorted(t.keys()),j_(t.get('defaultLeague'),300),t.get('leagueAbbrev'))
for g in ['eng.fa','eng.league_cup','uefa.champions']:
    s,j=get(f'{S}/soccer/{g}/teams/364/roster'); print('ROSTERCUP',g,s,len((j or {}).get('athletes',[])))
s,j=get(f'{S}/soccer/all/summary?event=401878739'); h=(j or {}).get('header',{}); c=(h.get('competitions') or [{}])[0]
print('HDR',j_({k:c.get(k) for k in ['date','status']},400)); print('HDRC',j_((c.get('competitors') or [{}])[0],600)); print('VENUE',j_((j or {}).get('gameInfo',{}).get('venue'),200))
s,j=get(f'{S}/basketball/nba/scoreboard?dates=20261220'); e=(j or {}).get('events',[{}])[0]
s,j=get(f"{S}/basketball/nba/summary?event={e.get('id')}"); pl=(j or {}).get('boxscore',{}).get('players',[{}]); st=pl[0].get('statistics',[{}])[0]
print('NBASUM',s,st.get('names') or st.get('labels'),j_((st.get('athletes') or [{}])[0],500))
s,j=get('https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/1966/overview'); o=(j or {}).get('statistics',{}); print('NBAOV',s,o.get('names'),[x.get('displayName') for x in o.get('splits',[])])
s,j=get('https://site.web.api.espn.com/apis/common/v3/search?query=antetokounmpo&limit=2&type=player'); print('NBASEARCH',s,j_([{k:i.get(k) for k in ['id','displayName','sport','league','label','headshot']} for i in (j or {}).get('items',[])],400))
PY
