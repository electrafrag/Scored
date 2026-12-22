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
S='https://site.api.espn.com/apis/site/v2/sports'
for p in ['soccer/eng.fa','soccer/uefa.champions','soccer/eng.1','soccer/all','basketball/nba']:
    for d in ['202701','202612','2026']:
        s,j=get(f'{S}/{p}/scoreboard?dates={d}&limit=1000'); ev=(j or {}).get('events',[])
        print('MONTH',p,d,s,len(ev),(ev[0]['date'] if ev else None),(ev[-1]['date'] if ev else None))
PY
