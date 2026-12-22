#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip,urllib.parse,collections,concurrent.futures as cf
def get(u,raw=False):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ScoredApp/1.0 (probe)','Accept-Encoding':'gzip'}),timeout=25)
        b=r.read()
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        return r.status, b if raw else json.loads(b)
    except Exception as e: return str(e)[:60], None
def j_(o,n=700): return json.dumps(o,separators=(',',':'))[:n]
S='https://site.api.espn.com/apis/site/v2/sports/soccer'
s,j=get('https://site.api.espn.com/apis/site/v2/leagues/dropdown?sport=soccer&limit=1000'); ls=(j or {}).get('leagues',[])
print('LKEYS',sorted({k for l in ls for k in l}))
by={l['id']:l for l in ls}
print('LSAMPLE',[(l['slug'],l['id'],l.get('alternateId'),l.get('shortName')) for l in ls if l['slug'] in ('eng.1','esp.1','uefa.champions','gre.1','eng.fa','esp.copa_del_rey','ita.coppa_italia','ger.dfb_pokal','fra.coupe_de_france','ksa.1','usa.1','tur.1','gre.cup')])
miss=collections.Counter(); names={}
for d in ['20261220','20261222','20261226','20261115']:
    s,j=get(f'{S}/all/scoreboard?dates={d}&limit=500')
    for e in (j or {}).get('events',[]):
        lid=e['uid'].split('~')[1][2:]
        if lid not in by: miss[lid]+=1; names[lid]=e['competitions'][0].get('altGameNote')
    print('COVER',d,len((j or {}).get('events',[])),'unmapped',sum(miss.values()))
print('MISS',[(k,names[k]) for k in miss][:20])
def head(u): s,b=get(u,True); return s
with cf.ThreadPoolExecutor(10) as ex: res=list(ex.map(lambda l:head(f"https://a.espncdn.com/i/leaguelogos/soccer/500/{l.get('alternateId')}.png"),ls))
print('LOGOS ok',sum(1 for r in res if r==200),'of',len(ls))
for q in ['all/teams/364','all/teams/364/roster','all/teams/364/schedule','all/teams/364/schedule?fixture=true','eng.1/teams/364/schedule?fixture=true']:
    s,j=get(f'{S}/{q}'); j=j or {}
    ev=j.get('events',[])
    print('TEAM',q,s,list(j.keys())[:8],'events',len(ev),[ (e.get('date')[:10],(e.get('league') or {}).get('abbreviation'),(e.get('league') or {}).get('slug')) for e in ev[:5]],'athletes',len(j.get('athletes',[])))
for g in ['eng.fa','ned.1','tur.1']:
    s,j=get(f'https://site.api.espn.com/apis/v2/sports/soccer/{g}/standings'); print('STAND',g,s,len((j or {}).get('children',[])))
print('RPM',head('https://a.espncdn.com/i/headshots/rpm/players/full/5829.png'),head('https://a.espncdn.com/i/headshots/rpm/players/full/4665.png'))
u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',formatversion=2,redirects=1,prop='pageimages|description',piprop='thumbnail',pithumbsize=320,pilimit=50,titles='Erling Haaland|Gabriel Magalhães|Rodri|Ederson|Pedro Porro|Vinícius Júnior|Andrea Kimi Antonelli|Alisson Becker'))
s,j=get(u); q=(j or {}).get('query',{})
print('BATCH',s,'redirects',j_(q.get('redirects'),300),'normalized',j_(q.get('normalized'),200))
for p in q.get('pages',[]): print('PAGE',p['title'],'|',p.get('description'),'|',(p.get('thumbnail') or {}).get('source','')[:80])
s,b=get((q.get('pages',[{}])[0].get('thumbnail') or {}).get('source','https://x.invalid'),True); print('THUMB',s,len(b or b''))
s,j=get('https://site.api.espn.com/apis/site/v2/sports/basketball/nbl/scoreboard?dates=20261222'); e=(j or {}).get('events',[{}])[0]; print('NBL',s,j_(e.get('competitions',[{}])[0].get('competitors',[{}])[0].get('team'),300))
PY
