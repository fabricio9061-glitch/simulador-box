// Mide de qué muere cada especie sin aldeanos: node herramientas/medir-fauna.mjs REPO SEMILLA DIAS salida.json [especies,a,seguir]
// Anota por día cuántos hay y, de cada muerte de los animales grandes, con cuánta hambre y sed murió. De las especies elegidas guarda además
// (en low, qué hace a cada rato todo el que anda con el hambre por debajo de 0.12)
// cada tarea (cuánto duró, cómo terminó, cuánto comió y qué quiso hacer después): sirve para ver por qué uno con comida al lado no come.
import http from 'node:http';import path from 'node:path';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias,sal,sigue='']=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const base=`http://127.0.0.1:${s.address().port}/`;
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];pag.on('pageerror',e=>errs.push(String(e)));pag.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(base+'?jugar&sprites=2d');await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
await pag.evaluate(async sigue=>{
  const S=__sb;S.clock.speed=0;window.requestAnimationFrame=()=>0;
  const {JOBS}=await import(new URL('src/systems/ai.js',location.href).href);
  const M=window.__m={known:new Map(),dead:[],jobs:[],low:[],sigue:new Set(sigue)};
  for(const k in JOBS){const d=JOBS[k],st=d.start,en=d.end;
    d.start=function(ctx,e,job){const id=ctx.w.get(e,'Species')?.id;if(M.sigue.has(id)){const n=ctx.w.get(e,'Needs'),p=ctx.w.get(e,'Position');job.__={k,e,id,t:ctx.tick,h:n.hunger,x:p.x|0,y:p.y|0,w:(ctx.w.get(e,'Brain').why??[]).map(a=>a.join(':')).join(' ')}}return st?.call(this,ctx,e,job)};
    d.end=function(ctx,e,job){const q=job.__;if(q){const n=ctx.w.get(e,'Needs');M.jobs.push([q.id,e,q.k,q.t,ctx.tick-q.t,+q.h.toFixed(2),+((n?.hunger??0)-q.h).toFixed(3),q.x,q.y,job.hill?`hill${job.hill.ants}@${job.hill.x},${job.hill.y}${job.hill.dead?'!':''} pos${ctx.w.get(e,'Position')?.x.toFixed(2)},${ctx.w.get(e,'Position')?.y.toFixed(2)}`:'',+job.bites||0,+job.t||0,String(job.label??''),q.w,(ctx.w.get(e,'Brain')?.why??[]).map(a=>a.join(':')).join(' ')]);job.__=null}return en?.call(this,ctx,e,job)};}
  M.sample=()=>{const w=S.world,now=new Set();
    for(const e of w.query('Species','Health','Needs')){now.add(e);const n=w.get(e,'Needs'),p=w.get(e,'Position'),h=w.get(e,'Health');M.known.set(e,{id:w.get(e,'Species').id,h:n.hunger,t:n.thirst,en:n.energy,x:p.x|0,y:p.y|0,b:S.map.bio[(p.y|0)*S.grid.w+(p.x|0)],a:+(w.get(e,'Age').ticks/3600).toFixed(1),hp:+(h.hp/h.max).toFixed(2),c:h.cause,j:w.get(e,'Brain')?.job?.label??w.get(e,'Brain')?.job?.type,mv:!!w.get(e,'Brain')?.mv})}
    for(const[e,o]of M.known)if(now.has(e)&&o.h<.12){const b=w.get(e,'Brain');M.low.push([S.clock.tick,e,o.id,o.x,o.y,+o.h.toFixed(2),+o.en.toFixed(2),o.t==null?null:+o.t.toFixed(2),b.job?.type??'',String(b.label??''),b.inDen?'adentro':b.asleep?'duerme':'',(b.why??[]).map(a=>a.join(':')).join(' ')])}
    for(const[e,o]of M.known)if(!now.has(e)){M.known.delete(e);const c=w.get(e,'Carcass')?.cause??o.c;M.dead.push({e,d:+(S.clock.tick/3600).toFixed(2),...o,c,h:+o.h.toFixed(2),t:o.t==null?null:+o.t.toFixed(2),en:+o.en.toFixed(2)})}};
  M.day=()=>{const n={},hun={};for(const o of M.known.values()){n[o.id]=(n[o.id]??0)+1;if(o.h<.3)hun[o.id]=(hun[o.id]??0)+1}const c={};for(const o of S.grid.critters)if(!o.gone)c[o.k]=(c[o.k]??0)+1;const g={};for(const o of S.grid.bugs)if(!o.gone)g[o.k]=(g[o.k]??0)+1;return{d:S.clock.tick/3600,n,hun,c,g,hills:(S.grid.anthills??[]).filter(a=>!a.dead).map(a=>[a.x,a.y,a.ants|0]),of:JSON.parse(JSON.stringify(S.stats.deathsOf??{}))}};
},sigue.split(',').filter(Boolean));
const D=[],t0=Date.now();
for(let d=0;d<+dias;d++){await pag.evaluate(()=>{for(let i=0;i<72;i++){__sb.simulate(50);__m.sample()}});const r=await pag.evaluate(()=>__m.day());D.push(r);
 const fin=await pag.evaluate(()=>({dead:__m.dead,jobs:__m.jobs,low:__m.low,eth:__sb.grid.eth}));
 console.log(`${semilla} d${d+1} ${(Date.now()-t0)/1000|0}s`,JSON.stringify(r.n),'hambre',JSON.stringify(fin.dead.filter(o=>o.h<=.02).reduce((a,o)=>(a[o.id]=(a[o.id]??0)+1,a),{})));
 await writeFile(sal,JSON.stringify({semilla,D,...fin,errs}));}
if(errs.length)console.log('ERRORES',errs.slice(0,5));
await nav.close();s.close();
