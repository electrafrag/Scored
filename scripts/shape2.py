import json
from shape import trim
def show(title,o,n=3500): print('==',title); print(json.dumps(trim(o),indent=0)[:n])
g=json.load(open('probe/gamelog.json'))
show('gamelog.seasonTypes[0]',g['seasonTypes'][0] if g.get('seasonTypes') else None)
ev=list(g['events'].items())[:1]
show('gamelog.event0',{k:{kk:vv for kk,vv in v.items() if kk not in('links','opponent')} for k,v in ev},1500)
s=json.load(open('probe/stats.json'))
show('stats.categories[0]',s['categories'][0] if s.get('categories') else s,2500)
show('stats keys',{k:(v if not isinstance(v,(list,dict)) else type(v).__name__) for k,v in s.items()},800)
o=json.load(open('probe/overview.json'))
show('overview.statistics',o['statistics'],2500)
a=json.load(open('probe/athlete.json'))
show('athlete.athlete',{k:v for k,v in a['athlete'].items() if k not in('links',)},3000)
r=json.load(open('probe/roster.json'))
inj=[x for x in r['athletes'] if x.get('injuries')]
show('roster injuries sample',inj[0]['injuries'] if inj else 'none',1200)
show('roster coach',r.get('coach'),800)
