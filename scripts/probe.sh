#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ScoredApp/1.0 (probe)','Accept-Encoding':'gzip'}),timeout=30)
        b=r.read()
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        return json.loads(b)
    except Exception as e: print('ERR',u,str(e)[:80]); return {}
S='https://site.api.espn.com/apis/site/v2/sports/soccer'
for lg,i in [('eng.1','364'),('esp.1','86'),('eng.1','382'),('eng.1','359'),('eng.1','363'),('gre.1','435')]:
    r=get(f'{S}/{lg}/teams/{i}/roster'); print('COACH',lg,i,json.dumps(r.get('coach'))[:700])
d=get('https://site.api.espn.com/apis/site/v2/leagues/dropdown?sport=soccer&limit=1000')
print('GRE',[(l.get('slug'),l.get('name')) for l in d.get('leagues',[]) if str(l.get('slug')).startswith('gre') or 'Greek' in str(l.get('name'))])
PY
