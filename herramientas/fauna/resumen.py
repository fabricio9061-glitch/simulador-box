import json,sys,collections
for f in sys.argv[1:]:
    try:d=json.load(open(f))
    except Exception as e: print(f,e);continue
    D=d['D'][-1]; print('==',f.split('/')[-1],'dia',round(D['d'],1),'errs',d.get('errs',[])[:2])
    h=collections.Counter(x['id'] for x in d['dead'] if x['h']<=.02); s=collections.Counter(x['id'] for x in d['dead'] if x['t'] is not None and x['t']<=.02)
    of=D['of']; cr={k:v['hambre'] for k,v in of.items() if isinstance(v,dict) and v.get('hambre') and k not in('isoca','torito','fly','butterfly','cricket','hopper','spider','beetle','caterpillar','maggot','dragonfly','nymph')and k not in h}
    print(' hambre',sum(h.values()),dict(h),'| sed',dict(s),'| chicos',cr,'| muertes',len(d['dead']))
    n=d['need']; print(' hambrientos%',sorted(((k,round(100*v['hun']/v['n'])) for k,v in n.items() if v['n']>200 and v['hun']/v['n']>.04),key=lambda a:-a[1])[:18])
    print(' vivos',D['n'])
