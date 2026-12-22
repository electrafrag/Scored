#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip
def get(u,raw=False):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Accept-Encoding':'gzip'}),timeout=20)
        b=r.read()
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        return r.status, b if raw else json.loads(b)
    except Exception as e: return str(e), None
S='https://site.api.espn.com/apis/site/v2/sports/soccer'; W='https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/253989'
for q in ['', '?fixture=true']:
    s,j=get(f'{S}/esp.1/teams/86/schedule{q}')
    ev=(j or {}).get('events',[])
    print('SCHED',q or 'default',s,len(ev),[ (e.get('date'), e.get('name'), e['competitions'][0]['status']['type'].get('state')) for e in ev[:3]])
s,j=get(W+'/overview'); st=(j or {}).get('statistics',{})
print('OVERVIEW',s,'names',st.get('names'),'display',st.get('displayNames'))
for sp in st.get('splits',[])[:6]: print('SPLIT',sp.get('displayName'),sp.get('stats'))
s,j=get(W+'/gamelog'); print('GAMELOG',s,list((j or {}).keys()),len((j or {}).get('events',{})),(j or {}).get('names'),[ (c.get('displayName'),len(c.get('events',[]))) for t in (j or {}).get('seasonTypes',[]) for c in t.get('categories',[])][:8])
for i in [23,15,12,10,9,2,2310,11,14,98]:
    for v in ['500','500-dark']:
        s,b=get(f'https://a.espncdn.com/i/leaguelogos/soccer/{v}/{i}.png',True); print('LOGO',i,v,s,len(b or b''))
for d in ['20261222','20261223','20261226']:
    out=[]
    for f in ['uefa.champions','uefa.europa','eng.1','esp.1','ita.1','ger.1','fra.1','gre.1']:
        s,j=get(f'{S}/{f}/scoreboard?dates={d}'); out.append((f,s,len((j or {}).get('events',[]))))
    print('DAY',d,out)
PY
