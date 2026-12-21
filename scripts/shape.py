import json,sys
def trim(o,d=0):
    if isinstance(o,dict):
        if d>9: return '{...}'
        return {k:trim(v,d+1) for k,v in list(o.items())[:40]}
    if isinstance(o,list):
        return [trim(x,d+1) for x in o[:2]]+(['...%d more'%(len(o)-2)] if len(o)>2 else [])
    if isinstance(o,str): return o[:70]
    return o
if __name__=="__main__":
  pass
for f in (sys.argv[1:] if __name__=="__main__" else []):
    try: j=json.load(open('probe/%s.json'%f))
    except Exception as e: print('==',f,'ERR',e); continue
    print('==',f); print(json.dumps(trim(j),indent=1)[:7000])
