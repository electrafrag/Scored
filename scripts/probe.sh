#!/usr/bin/env bash
python3 - <<'PY'
import json,urllib.request,gzip
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ScoredApp/1.0 (probe)','Accept-Encoding':'gzip'}),timeout=30)
        b=r.read(); n=len(b)
        if r.headers.get('Content-Encoding')=='gzip': b=gzip.decompress(b)
        print('GET',u.split('.com')[1][:110],r.status,'gz',n,'raw',len(b))
        return json.loads(b)
    except Exception as e: print('GET',u,str(e)[:80]); return {}
S='https://site.api.espn.com/apis/site/v2/sports'
W='https://site.web.api.espn.com/apis/common/v3/sports'
def keys(o): return sorted(o.keys()) if isinstance(o,dict) else type(o).__name__
j=get(S+'/soccer/all/scoreboard?dates=20261226&limit=500'); ev=j.get('events',[])
print('ALL n',len(ev),'leagues',len(j.get('leagues',[])))
if ev:
    e=ev[0]; c=e['competitions'][0]; t=c['competitors'][0]['team']
    print('EV',keys(e)); print('COMP',keys(c)); print('TEAM',keys(t)); print('STATUS',e.get('status'))
    print('with team.logo',sum(1 for e in ev if e['competitions'][0]['competitors'][0]['team'].get('logo')),'with odds',sum(1 for e in ev if e['competitions'][0].get('odds')),'with note',sum(1 for e in ev if e['competitions'][0].get('altGameNote')))
    print('NOTES',sorted({e['competitions'][0].get('altGameNote','') for e in ev})[:40])
    print('UID',e.get('uid'),'ODDS',json.dumps((c.get('odds') or [None])[0])[:600])
b=get(S+'/basketball/euroleague/scoreboard?dates=20261226')
if b.get('events'):
    t=b['events'][0]['competitions'][0]['competitors'][0]['team']; print('EUR team',keys(t),t.get('logo')); print('EUR league',[l.get('name') for l in b['leagues']],b['leagues'][0].get('logos',[{}])[0].get('href'))
n=get(S+'/basketball/nba/scoreboard?dates=20261220')
if n.get('events'):
    eid=n['events'][0]['id']
    s=get(S+'/basketball/nba/summary?event='+eid)
    pl=s.get('boxscore',{}).get('players',[])
    print('BOX teams',[(p.get('team',{}).get('id'),p.get('homeAway')) for p in pl]); print('HEADER',[(x['id'],x['homeAway']) for x in s['header']['competitions'][0]['competitors']])
    if pl:
        st=pl[0]['statistics'][0]; print('STAT',keys(st),st.get('names'),st.get('labels')); a=st['athletes'][0]; print('ATH',keys(a),keys(a['athlete']),a.get('starter'),a.get('stats'),a.get('didNotPlay'))
        aid=a['athlete']['id']
        base=W+'/basketball/nba/athletes/'+aid
        x=get(base); at=x.get('athlete',{}); print('NBA ath',keys(at),keys(at.get('team',{})),at.get('team',{}).get('slug'))
        o=get(base+'/overview'); st=o.get('statistics',{}); print('OVERVIEW',keys(o),keys(st),st.get('names'),[(sp.get('displayName'),len(sp.get('stats',[]))) for sp in st.get('splits',[])])
        g=get(base+'/gamelog'); print('GAMELOG',keys(g),g.get('names'),g.get('labels'),[ (t.get('displayName'),[ (c.get('type'),len(c.get('events',[]))) for c in t.get('categories',[])]) for t in g.get('seasonTypes',[])])
        bio=get(base+'/bio'); print('BIO',keys(bio),str(bio.get('teamHistory',[])[:2])[:400])
for q in ['schedule','schedule?fixture=true']:
    t=get(S+'/soccer/all/teams/86/'+q); ev=t.get('events',[])
    print(q,len(ev))
    if ev:
        e=ev[0]; c=e['competitions'][0]; print('SEV',keys(e),e.get('league',{}).get('name'),e.get('league',{}).get('slug')); cc=c['competitors'][0]; print('SCOMP',keys(cc),keys(cc['team']),cc.get('score'),c.get('status',{}).get('type',{}).get('state'))
ti=get(S+'/soccer/all/teams/86'); tm=ti.get('team',{}); print('TEAMINFO',keys(tm),tm.get('defaultLeague',{}).get('slug'),tm.get('record'),tm.get('standingSummary'))
r=get(S+'/soccer/esp.1/teams/86'); tm=r.get('team',{}); print('LEAGUETEAM',keys(tm),tm.get('record',{}).get('items',[{}])[0].get('summary'),tm.get('standingSummary'),tm.get('franchise',{}).get('venue',{}).get('fullName'))
f=get('https://site.api.espn.com/apis/v2/sports/racing/f1/standings'); ch=f.get('children',[{}])
print('F1',[c.get('name') for c in ch]); es=ch[0].get('standings',{}).get('entries',[])[:4]; print([(e.get('athlete',{}).get('id'),e.get('athlete',{}).get('displayName')) for e in es])
d=get('https://api.jolpi.ca/ergast/f1/current/driverStandings.json'); ds=d.get('MRData',{}).get('StandingsTable',{}).get('StandingsLists',[{}])[0].get('DriverStandings',[])
print([(x['Driver'].get('givenName'),x['Driver'].get('familyName'),x['Driver'].get('url','')[-40:]) for x in ds[:5]])
x=get(S+'/soccer/all/summary?event='+str((get(S+'/soccer/all/scoreboard?dates=20261226&limit=500').get('events') or [{'id':0}])[0]['id']))
print('SUM',keys(x), x.get('header',{}).get('league',{}).get('slug'), keys(x.get('header',{}).get('competitions',[{}])[0]), x.get('gameInfo',{}).get('venue',{}).get('fullName'))
hc=x.get('header',{}).get('competitions',[{}])[0]; print('STAT',hc.get('status')); print('HCOMP',keys(hc.get('competitors',[{}])[0]),keys(hc.get('competitors',[{}])[0].get('team',{})))
PY
