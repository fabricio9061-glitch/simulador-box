// Qué pesa más en el mundo, sin el dibujo: ms por paso y por función.   NODE_PATH=$(npm root -g) node herramientas/perfil-mundo.cjs . 2026 1500 45
// PARTIDA=ruta.json abre una partida guardada en vez de un mundo nuevo.
// HIJOS=critterSystem.parts,aiSystem.parts muestra además cuánto se lleva cada cosa que llaman esas funciones.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [RAIZ,SEED='2026',N='1500',TOP='45',LIN='']=process.argv.slice(2);const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname;const f=path.join(RAIZ,p==='/'?'/index.html':p);fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'}).end(d)})});
s.listen(0,async()=>{const b=await chromium.launch({args:process.env.JS?['--js-flags='+process.env.JS]:[]});const g=await b.newPage({viewport:{width:600,height:400}});g.on('pageerror',e=>console.log('ERR',e.message));
if(process.env.KEYS)await g.addInitScript('window.__KEYS='+fs.readFileSync(process.env.KEYS,'utf8'));await g.addInitScript(sd=>{window.claude={hot:{data:{seed:+sd}}};localStorage.setItem('simuladorbox.shaders','0');localStorage.setItem('simuladorbox.opciones',JSON.stringify({autosave:0,mute:true}))},SEED);
await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await g.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
await g.evaluate(sv=>{window.requestAnimationFrame=()=>0;if(sv)__sb.load(sv);__sb.simulate(sv?100:500)},process.env.PARTIDA?fs.readFileSync(process.env.PARTIDA,'utf8'):null);
const c=await g.context().newCDPSession(g);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});await c.send('Profiler.start');
const ms=await g.evaluate(n=>{const a=performance.now();__sb.simulate(n);return performance.now()-a},+N);
const {profile:P}=await c.send('Profiler.stop');console.log(`semilla ${SEED}: ${(ms/N).toFixed(2)} ms por paso`);
const by=new Map(P.nodes.map(n=>[n.id,n])),self=new Map();for(let i=0;i<P.samples.length;i++)self.set(P.samples[i],(self.get(P.samples[i])||0)+P.timeDeltas[i]/1000);
const S=new Map(),I=new Map(),L=new Map(),add=(m,k,v)=>m.set(k,(m.get(k)||0)+v);const nm=n=>`${n.callFrame.functionName||'(anon)'} ${path.basename(n.callFrame.url.split('?')[0])}:${n.callFrame.lineNumber+1}`;
const walk=(n,st)=>{const k=nm(n),v=self.get(n.id)||0;add(S,k,v);const fresh=!st.has(k);if(fresh)st.add(k);let t=v;for(const c of n.children||[])t+=walk(by.get(c),st);if(fresh){st.delete(k);add(I,k,t)}
if(LIN&&new RegExp(LIN).test(k))for(const p of n.positionTicks||[])add(L,path.basename(n.callFrame.url.split('?')[0])+':'+p.line,p.ticks*0.2);return t};walk(P.nodes[0],new Set());
if(process.env.HIJOS)for(const h of process.env.HIJOS.split(',')){const M=new Map();const wk=(n)=>{let t=self.get(n.id)||0;for(const c of n.children||[])t+=wk(by.get(c));if(n.par&&n.par.callFrame.functionName===h)add(M,nm(n),t);return t};for(const n of P.nodes)for(const c of n.children||[])by.get(c).par=n;wk(P.nodes[0]);console.log('== hijos de',h);for(const [k,v] of [...M].sort((a,b)=>b[1]-a[1]).slice(0,45))console.log((v/N).toFixed(3),k)}
const show=(m,t)=>{console.log('--',t);for(const [k,v] of [...m].sort((a,b)=>b[1]-a[1]).slice(0,+TOP))console.log((v/N).toFixed(3),k)};show(S,'propio');show(I,'total');if(LIN)show(L,'líneas');await b.close();s.close();});
