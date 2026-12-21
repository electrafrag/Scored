import json
from shape import trim
def show(title,o,n=3000): print('==',title); print(json.dumps(trim(o),separators=(',',':'))[:n])
b=json.load(open('probe/bio.json'))
show('bio.teamHistory',b['teamHistory'],1800)
o=json.load(open('probe/overview.json'))
st=o['statistics']
show('overview.statistics.keys',{k:(v if not isinstance(v,(list,dict)) else type(v).__name__) for k,v in st.items()},500)
show('overview.statistics.splits',st.get('splits'),1800)
a=json.load(open('probe/athlete.json'))['athlete']
show('athlete.keys',list(a.keys()),600)
show('athlete.team',a.get('team'),500); show('athlete.headshot',a.get('headshot'),200); show('athlete.position',a.get('position'),200)
r=json.load(open('probe/roster.json'))
inj=[x for x in r['athletes'] if x.get('injuries')]
show('roster injuries sample',inj[0]['injuries'] if inj else 'none',1000)
show('roster coach',r.get('coach'),600)
show('roster athlete keys',list(r['athletes'][0].keys()),500)
s=json.load(open('probe/stats.json'))
show('stats.leagues',s.get('leagues'),500)
c=s['categories']
show('stats cats',[x['displayName'] for x in c],300)
show('stats.teams',s['teams'],400)
sc=json.load(open('probe/search.json'))['items'][0]
show('search item keys',{k:(v if not isinstance(v,(list,dict)) else type(v).__name__) for k,v in sc.items()},900)
