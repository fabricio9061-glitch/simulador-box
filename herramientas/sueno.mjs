// Mide el sueño y la energía de cada especie: node herramientas/sueno.mjs . 2026 2 (carpeta, semilla, días). Junto con sueno-noche.mjs.
// uso: node sueno.mjs REPO SEMILLA DIAS  -> por especie: veces que se acuesta, horas dormido, cansado; y los puestos de noche
import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias]=process.argv.slice(2);const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:1280,height:800}});const errs=[];pag.on('pageerror',e=>errs.push(String(e.stack??e)));pag.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await pag.addInitScript(data=>{window.claude={hot:{data}}},{seed:+semilla,size:1,fauna:1});
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing&&__sb.grid?.critters,null,{timeout:120000});
const r=await pag.evaluate(async dias=>{
 const S=__sb,w=S.world;S.clock.speed=0;window.requestAnimationFrame=()=>0;
 const {spawnAnimal}=await import(new URL('src/entities/spawn.js',location.href).href);const {dozing}=await import(new URL('src/world/critter-mind.js',location.href).href);
 const A={},was=new Map();const N=dias*3600/20;
 const put=(id,e,sl,x)=>{const a=A[id]??={n:0,sl:0,naps:0,en:0,sue:0,rest:0,puff:0,night:0,nsl:0};a.n++;if(sl){a.sl++;if(!was.get(e))a.naps++}was.set(e,sl);if(S.clock.isNight){a.night++;if(sl)a.nsl++}a.en+=x[0];a.sue+=x[1];a.zz=(a.zz??0)+(x[1]>=0&&x[1]<.08);if(x[2])a.rest++;if(x[3])a.puff++};
 for(let i=0;i<N;i++){S.simulate(20);for(const e of w.query('Species','Health','Needs','Brain')){const n=w.get(e,'Needs'),b=w.get(e,'Brain');put(w.get(e,'Species').id,e,b.asleep,[n.energy,n.sleep??-1,b.resting,n.puff])}
  for(const c of S.grid.critters)if(!c.gone)put('c:'+c.k,c.e,dozing(c),[c.ve??1,c.vs??-1,0,0])}
 const out={};for(const k in A){const a=A[k],d=a.n/180;out[k]=[+(a.sl/a.n*24).toFixed(1)+'h',+(a.naps/d).toFixed(1)+' veces/dia','noche '+Math.round(a.nsl/a.night*100)+'%','E '+(a.en/a.n).toFixed(2),'S '+(a.sue/a.n).toFixed(2),'echado '+Math.round(a.rest/a.n*100)+'%','sinaliento '+(a.puff/a.n*100).toFixed(1)+'%','muerto de sueño '+Math.round(a.zz/a.n*100)+'%'].join(' ')}
 return{out,L:[]}},+dias);
for(const k in r.out)console.log(k.padEnd(14),r.out[k]);console.log(r.L.join('\n'));console.log('ERR',errs.length,errs.slice(0,4));await nav.close();s.close();
