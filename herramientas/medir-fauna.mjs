// Mide de qué muere cada especie sin aldeanos: node herramientas/medir-fauna.mjs REPO SEMILLA DIAS salida.json [especies,a,seguir]
// Con TAM=0, 1 o 2 delante se elige el tamaño de la isla (chica, mediana o grande) y con FAUNA=0.4, 1 o 2 la opción «Animales al empezar».
// Anota por día cuántos hay y, de cada muerte de los animales grandes, con cuánta hambre y sed murió. De las especies elegidas guarda además
// (en low, qué hace a cada rato todo el que anda con el hambre por debajo de 0.12)
// cada tarea (cuánto duró, cómo terminó, cuánto comió, qué quiso hacer después y, si huía, de quién): sirve para ver por qué uno con comida al lado no come.
// En cria, de cada especie grande: cada vez que se miró a una hembra adulta, qué le faltaba para criar o, si estaba lista, qué le faltaba al macho.
// Si entre las elegidas hay criaturas chicas (octopus, anteater, eagle...), en crit va cada una cada 200 pasos y en critMuertes cómo murió.
// En mos, las moscas: dónde están, qué les pasa a las hembras, las larvas y huevos por laguna y cuánta alga hay. En jag, cada jaguar vivo.
// En need, de cada especie (también las criaturas chicas): cuántas veces se la miró, cuántas estaba con hambre (menos de 0,3), cuántas de esas con fruta
// o bayas a 12 casillas, y qué hacía. sinComer: hambrientos que a la vez no buscaban comida.
import http from 'node:http';import path from 'node:path';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias,sal,sigue='']=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const base=`http://127.0.0.1:${s.address().port}/`;
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];pag.on('pageerror',e=>errs.push(String(e)));pag.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await pag.addInitScript(data=>{window.claude={hot:{data}}},{seed:+semilla,size:+(process.env.TAM??1),fauna:+(process.env.FAUNA??1)});
await pag.goto(base+'?jugar&sprites=2d');await pag.waitForFunction(()=>window.__sb?.playing&&__sb.grid?.critters,null,{timeout:120000});
await pag.evaluate(async sigue=>{
  const S=__sb;S.clock.speed=0;window.requestAnimationFrame=()=>0;
  const {JOBS}=await import(new URL('src/systems/ai.js',location.href).href);
  const sen=await import(new URL('src/ai/senses.js',location.href).href);
  const M=window.__m={need:{},known:new Map(),dead:[],k:0,jobs:[],low:[],sigue:new Set(sigue),crit:[],critMuertes:[]};
  // De las criaturas chicas elegidas (octopus, anteater, eagle...): qué hace cada una cada 200 pasos, y cómo estaba al morir.
  const seen=(o,x)=>[S.clock.tick,o.e,o.k,o.s,+(o.vf??0).toFixed(2),+(o.sz??1).toFixed(2),o.young?1:0,+(((o.age??S.clock.tick-(o.born??0)))/3600).toFixed(1),+o.x.toFixed(1),+o.y.toFixed(1),...x];
  const die0=globalThis.__sbDeath;globalThis.__sbDeath=(c,cause)=>{if(M.sigue.has(c.k))M.critMuertes.push(seen(c,[cause,+(c.vh??0).toFixed(2),+(c.vw??1).toFixed(2),c.spent?1:0]));return die0?.(c,cause)};
  for(const k in JOBS){const d=JOBS[k],st=d.start,en=d.end;
    d.start=function(ctx,e,job){const id=ctx.w.get(e,'Species')?.id;if(M.sigue.has(id)){const n=ctx.w.get(e,'Needs'),p=ctx.w.get(e,'Position');let de='';if(k==='Flee'){const q=sen.threatNear(ctx.w,e),al=ctx.w.get(e,'Brain').alarm;de=q?`${ctx.w.get(q.e,'Species').id} a ${q.d.toFixed(1)} ${q.seen?'visto':'no visto'} ${q.intent} ${ctx.w.get(q.e,'Brain').job?.type??'-'}`:al?`alarma ${al.k} ${al.saw?'propia':'ajena'}`:'nada'}job.__={k,e,id,de,t:ctx.tick,h:n.hunger,x:p.x|0,y:p.y|0,w:(ctx.w.get(e,'Brain').why??[]).map(a=>a.join(':')).join(' ')}}return st?.call(this,ctx,e,job)};
    d.end=function(ctx,e,job){const q=job.__;if(q){const n=ctx.w.get(e,'Needs');M.jobs.push([q.id,e,q.k,q.t,ctx.tick-q.t,+q.h.toFixed(2),+((n?.hunger??0)-q.h).toFixed(3),q.x,q.y,job.hill?`hill${job.hill.ants}@${job.hill.x},${job.hill.y}${job.hill.dead?'!':''} pos${ctx.w.get(e,'Position')?.x.toFixed(2)},${ctx.w.get(e,'Position')?.y.toFixed(2)}`:'',+job.bites||0,+job.t||0,String(job.label??''),q.w,(ctx.w.get(e,'Brain')?.why??[]).map(a=>a.join(':')).join(' '),q.de]);job.__=null}return en?.call(this,ctx,e,job)};}
  const fruity=(x,y)=>{const g=S.grid,R=12;let n=0;for(let b=Math.max(0,y-R|0);b<=Math.min(g.h-1,y+R);b++)for(let a=Math.max(0,x-R|0);a<=Math.min(g.w-1,x+R);a++){const i=b*g.w+a;if(g.berries[i]>=1||g.fallen[i]>=1||g.tree[i]&&g.fruit[i]>=1)n++}return n};
  const tally=(k,h,x,y,doing)=>{const o=M.need[k]??={n:0,hun:0,fruit:0,avg:0,by:{},all:{}};o.n++;o.avg+=h;o.all[doing]=(o.all[doing]??0)+1;if(h<.3){o.hun++;if(fruity(x,y))o.fruit++;o.by[doing]=(o.by[doing]??0)+1}};
  const rep=await import(new URL('src/systems/reproduction.js',location.href).href),herd=await import(new URL('src/ai/herd.js',location.href).href),{lifeStage}=await import(new URL('src/entities/spawn.js',location.href).href);
  const {SPECIES}=await import(new URL('src/data/species.js',location.href).href),{breedBlock}=await import(new URL('src/ai/vitality.js',location.href).href);
  const lacks=(w,e,t)=>{const sp=SPECIES[w.get(e,'Species').id],n=w.get(e,'Needs'),h=w.get(e,'Health');           // lo primero que le falta (el mismo orden que canBreed)
    return w.has(e,'Pregnancy')?'preñada':h.hp<h.max*.7?'herida':n.hunger<(sp.breedFed??.6)?'hambre':n.energy<.3?'cansada':(w.get(e,'Breeding')?.restUntil??0)>t?'descansa':breedBlock(w,e)?'estrés o vejez':!rep.inSeason(sp,t,n)?'fuera de época':rep.crowded(w,e,t)?'sin lugar':sp.condNeeded&&!rep.wellFed(n,sp)?'viene flaca':rep.canBreed(w,e,t)?null:'empolla u otra no la deja'};
  M.cria={};
  const breeding=()=>{const w=S.world,t=S.clock.tick,by={};for(const e of w.query('Species','Health','Needs','Sex')){const id=w.get(e,'Species').id;if(id!=='human'&&lifeStage(w,e)==='adult')(by[id]??={M:[],F:[]})[w.get(e,'Sex').sex].push(e)}
    for(const id in by){const o=M.cria[id]??={};for(const f of by[id].F){let why=lacks(w,f,t);
      if(!why){const p=w.get(f,'Position'),D=m=>{const q=w.get(m,'Position');return Math.hypot(q.x-p.x,q.y-p.y)},ms=by[id].M,un=ms.filter(m=>!herd.kin(w,f,m)),ok=un.filter(m=>rep.canBreed(w,m,t)),sp=SPECIES[id],r=Math.max(sp.sight*2,sp.trail??0),near=ok.filter(m=>D(m)<r);
        why='LISTA: '+(!ms.length?'no hay machos':!un.length?'todos parientes':!ok.length?'macho '+lacks(w,un.sort((a,b)=>D(a)-D(b))[0],t):!near.length?'macho lejos':near.some(m=>w.get(m,'Brain').job?.type==='Mate')?'la cortejan':near.some(m=>(w.get(m,'Brain').turnedDown?.[f]??0)>t)?'lo rechazó':near.every(m=>w.get(m,'Brain').asleep)?'macho duerme':'macho ocupado: '+(w.get(near[0],'Brain').job?.type??'-'))}
      o[why]=(o[why]??0)+1}}};
  M.sample=()=>{const w=S.world,now=new Set();
    if(M.sigue.size&&M.k%4===0)for(const c of S.grid.critters)if(!c.gone&&M.sigue.has(c.k))M.crit.push(seen(c,[c.mv?1:0,c.want??'']));
    if(++M.k%4===0){breeding();for(const e of w.query('Species','Health','Needs')){const p=w.get(e,'Position'),b=w.get(e,'Brain');tally(w.get(e,'Species').id,w.get(e,'Needs').hunger,p.x,p.y,b?.asleep?'duerme':b?.job?.type??'-')}
      for(const c of S.grid.critters)if(!c.gone&&c.vf!=null)tally(c.k+(c.k==='pfish'?c.sp:''),c.vf,c.x,c.y,c.s??'-')}
    for(const e of w.query('Species','Health','Needs')){now.add(e);const n=w.get(e,'Needs'),p=w.get(e,'Position'),h=w.get(e,'Health');M.known.set(e,{id:w.get(e,'Species').id,h:n.hunger,t:n.thirst,en:n.energy,x:p.x|0,y:p.y|0,b:S.map.bio[(p.y|0)*S.grid.w+(p.x|0)],a:+(w.get(e,'Age').ticks/3600).toFixed(1),hp:+(h.hp/h.max).toFixed(2),c:h.cause,j:w.get(e,'Brain')?.job?.label??w.get(e,'Brain')?.job?.type,mv:!!w.get(e,'Brain')?.mv})}
    for(const[e,o]of M.known)if(now.has(e)&&o.h<.12){const b=w.get(e,'Brain');M.low.push([S.clock.tick,e,o.id,o.x,o.y,+o.h.toFixed(2),+o.en.toFixed(2),o.t==null?null:+o.t.toFixed(2),b.job?.type??'',String(b.label??''),b.inDen?'adentro':b.asleep?'duerme':'',(b.why??[]).map(a=>a.join(':')).join(' ')])}
    for(const[e,o]of M.known)if(!now.has(e)){M.known.delete(e);const c=w.get(e,'Carcass')?.cause??o.c;M.dead.push({e,d:+(S.clock.tick/3600).toFixed(2),...o,c,h:+o.h.toFixed(2),t:o.t==null?null:+o.t.toFixed(2),en:+o.en.toFixed(2)})}};
  const {algaeOf:alg}=await import(new URL('src/world/algae.js',location.href).href);
  M.day=()=>{const kk=Math.round(S.grid.critters.reduce((a,o)=>o.k==='krill'&&!o.gone?a+(o.n??0)*(o.mm??0)**3/1e9:a,0));const n={},hun={};for(const o of M.known.values()){n[o.id]=(n[o.id]??0)+1;if(o.h<.3)hun[o.id]=(hun[o.id]??0)+1}const c={};for(const o of S.grid.critters)if(!o.gone)c[o.k]=(c[o.k]??0)+1;const ranas=S.grid.critters.filter(o=>o.k==='frog'&&!o.gone).map(o=>[o.uid,o.young?1:0,+(o.vf??0).toFixed(2),o.s,o.L,o.inland?1:0,(o.dispU??0)>S.clock.tick?1:0]);const g={};for(const o of S.grid.bugs)if(!o.gone)g[o.k]=(g[o.k]??0)+1;const mos=(()=>{const f=S.grid.bugs.filter(b=>b.k==='fly'&&!b.gone),l=S.grid.bugs.filter(b=>b.k==='maggot'&&!b.gone),t=S.clock.tick,cu=(a,k)=>a.reduce((o,b)=>{const q=k(b);o[q]=(o[q]??0)+1;return o},{});
    return{lugar:cu(f,b=>b.home?.t==='shore'?'L'+b.home.L:b.home?.t??'sin'),hembras:cu(f.filter(b=>b.sex==='F'),b=>t-b.born<1080?'joven':!b.sp?'sin pareja':(b.vf??0)<.45?'hambre':t<(b.layAt??0)?'espera '+(b.layWhy??'recién puso'):b.home?.t==='herd'?'ganado':'lista'),larvas:cu(l,b=>(b.wet?'L'+b.L:'tierra')+(b.s==='pupa'?' pupa':'')),flacas:l.filter(b=>(b.vf??1)<.3).length,huevos:(S.grid.bugLife?.flyEggs??[]).reduce((a,e)=>a+(e.done?0:e.n),0),lagos:(S.grid.lakes??[]).filter(L=>!L.sea).map(L=>[L.id,L.level|0,L.shore?.length??0,L.tiles.length,+(alg(S.grid,L)??0).toFixed(2)]),carne:[...S.world.query('Carcass')].length}})();
    const jag=S.grid.critters.filter(o=>o.k==='jaguar'&&!o.gone).map(o=>[o.uid,o.sex,o.young?1:0,+(o.vf??1).toFixed(2),+(o.vw??1).toFixed(2),+(o.vh??1).toFixed(2),o.s]);return{mos,jag,ranas,kk,d:S.clock.tick/3600,n,hun,c,g,hills:(S.grid.anthills??[]).filter(a=>!a.dead).map(a=>[a.x,a.y,a.ants|0]),of:JSON.parse(JSON.stringify(S.stats.deathsOf??{})),nac:{...S.stats.births}}};
},sigue.split(',').filter(Boolean));
const D=[await pag.evaluate(()=>{__m.sample();return __m.day()})],t0=Date.now();
for(let d=0;d<+dias;d++){await pag.evaluate(()=>{for(let i=0;i<72;i++){__sb.simulate(50);__m.sample()}});const r=await pag.evaluate(()=>__m.day());D.push(r);
 const fin=await pag.evaluate(()=>({dead:__m.dead,jobs:__m.jobs,low:__m.low,need:__m.need,cria:__m.cria,crit:__m.crit,critMuertes:__m.critMuertes,eth:__sb.grid.eth}));
 console.log(`${semilla} d${d+1} ${(Date.now()-t0)/1000|0}s`,JSON.stringify(r.n),'hambre',JSON.stringify(fin.dead.filter(o=>o.h<=.02).reduce((a,o)=>(a[o.id]=(a[o.id]??0)+1,a),{})));
 await writeFile(sal,JSON.stringify({semilla,D,...fin,errs}));}
if(errs.length)console.log('ERRORES',errs.slice(0,5));
await nav.close();s.close();
