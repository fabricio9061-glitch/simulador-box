#!/usr/bin/env python3
import sys,json,urllib.request
port=sys.argv[1]; a=sys.argv[2:]
if a[0]=='shot': o=dict(f=a[1],x=float(a[2]),y=float(a[3]),z=float(a[4]))
else: o=dict(js=open(a[0]).read() if a[0].startswith('/') else a[0])
print(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(f'http://127.0.0.1:{port}',json.dumps(o).encode()),timeout=3000).read().decode()[:int(__import__("os").environ.get("N","6000"))])
