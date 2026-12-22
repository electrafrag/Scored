#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip,urllib.parse,concurrent.futures as cf
def get(u,raw=False):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ScoredApp/1.0 (probe)','Accept-Encoding':'gzip'}),timeout=25)
        b=r.read()
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        return r.status, b if raw else json.loads(b)
    except Exception as e: return str(e)[:60], None
def j_(o,n=700): return json.dumps(o,separators=(',',':'))[:n]
S='https://site.api.espn.com/apis/site/v2/sports'; C='https://sports.core.api.espn.com/v2/sports'
first=None
for d in ['20261220','20261222','20261226']:
    for q in ['','&limit=500']:
        s,j=get(f'{S}/soccer/all/scoreboard?dates={d}{q}'); j=j or {}
        print('ALL',d,q,s,list(j.keys()),len(j.get('events',[])),len(j.get('leagues',[])))
        if d=='20261220' and q and j.get('events'):
            e=j['events'][0]; first=e['id']
            print('EV keys',list(e.keys()),'uid',e.get('uid'),'season',j_(e.get('season')))
            c=e['competitions'][0]; print('COMP keys',list(c.keys()),'note',c.get('altGameNote'),j_(c.get('notes')))
            print('TEAM',j_(c['competitors'][0]['team'],600))
            print('ELINK',j_(e.get('links',[])[:2],300))
            print('LEAGUES0',j_(j.get('leagues',[])[:2],900))
            import collections
            print('UIDS',collections.Counter(x.get('uid','').split('~')[1] for x in j['events']).most_common(40))
            print('SLUGS',collections.Counter((x.get('season') or {}).get('slug') for x in j['events']).most_common(12))
if first:
    s,j=get(f'{S}/soccer/all/summary?event={first}'); print('SUMMARY all',s,list((j or {}).keys())[:14], j_((j or {}).get('header',{}).get('league'),300))
s,j=get('https://site.api.espn.com/apis/site/v2/leagues/dropdown?sport=soccer&limit=1000')
ls=(j or {}).get('leagues',[]); print('DROPDOWN',s,list((j or {}).keys()),len(ls),j_(ls[:2],900))
s,j=get(f'{C}/soccer/leagues?limit=1000'); print('CORE soccer leagues',s,(j or {}).get('count'),j_((j or {}).get('items',[])[:2],300))
s,j=get(f'{C}/basketball/leagues?limit=100'); refs=[i['$ref'] for i in (j or {}).get('items',[])]
slugs=[r.split('/leagues/')[1].split('?')[0] for r in refs]; print('BBALL',s,slugs)
for g in slugs:
    s,j=get(f'{S}/basketball/{g}/scoreboard?dates=20261222'); j=j or {}
    print('BB',g,s,len(j.get('events',[])),(j.get('leagues') or [{}])[0].get('name'))
def head(u):
    s,b=get(u,True); return s,len(b or b'')
for tid in ['382','364','86']:
    lg='esp.1' if tid=='86' else 'eng.1'
    s,j=get(f'{S}/soccer/{lg}/teams/{tid}/roster'); at=(j or {}).get('athletes',[])
    with cf.ThreadPoolExecutor(8) as ex: res=list(ex.map(lambda a:head(f"https://a.espncdn.com/i/headshots/soccer/players/full/{a['id']}.png")[0],at))
    print('SOCCER HEADSHOTS team',tid,len(at),'ok',sum(1 for r in res if r==200),'with href',sum(1 for a in at if a.get('headshot')), [a['displayName'] for a,r in zip(at,res) if r==200][:8])
s,j=get(f'{S}/basketball/nba/teams/13/roster'); at=(j or {}).get('athletes',[]); print('NBA roster',s,len(at),j_({k:at[0].get(k) for k in ['id','displayName','headshot','jersey']} if at else {},300))
s,j=get(f'{S}/basketball/nba/teams'); print('NBA teams',s,len((j or {}).get('sports',[{}])[0].get('leagues',[{}])[0].get('teams',[])))
for u in ['https://site.api.espn.com/apis/v2/sports/racing/f1/standings',f'{S}/racing/f1/scoreboard']:
    s,j=get(u); j=j or {}
    print('F1',u.split('/')[-1],s,list(j.keys()))
    if 'children' in j:
        ent=j['children'][0].get('standings',{}).get('entries',[]); print('F1ENT',len(ent),j_(ent[:1],900))
    if j.get('events'):
        comp=j['events'][0]['competitions'][-1]; print('F1COMP',j_(comp.get('competitors',[])[:1],700))
s,j=get('https://api.jolpi.ca/ergast/f1/current/driverstandings.json'); 
try: print('JOLPICA',s,j_(j['MRData']['StandingsTable']['StandingsLists'][0]['DriverStandings'][0],600))
except Exception as e: print('JOLPICA',s,e)
for n,h in [('Erling Haaland','footballer'),('Gabriel Magalhaes','footballer'),('Lamine Yamal','footballer'),('Kai Havertz','footballer')]:
    u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',generator='search',gsrsearch=f'{n} {h}',gsrlimit=3,prop='pageimages|description',piprop='thumbnail',pithumbsize=320))
    s,j=get(u); pg=sorted((j or {}).get('query',{}).get('pages',{}).values(),key=lambda p:p.get('index',9))
    print('WIKI',n,s,[(p['title'],p.get('description'),(p.get('thumbnail') or {}).get('source','')[:90]) for p in pg[:2]])
for t in ['364','367','393','382']:
    print('DARKLOGO',t,head(f'https://a.espncdn.com/i/teamlogos/soccer/500/{t}.png'),head(f'https://a.espncdn.com/i/teamlogos/soccer/500-dark/{t}.png'))
s,j=get('https://site.web.api.espn.com/apis/common/v3/search?query=haaland&limit=2&type=player'); print('SEARCH',s,j_((j or {}).get('items',[])[:1],800))
s,j=get('https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/1966'); a=(j or {}).get('athlete',{}); print('NBAATH',s,a.get('displayName'),j_(a.get('headshot'),200))
PY
