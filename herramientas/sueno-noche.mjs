// Ocho aldeanos y, a las 22, gente y animales recién puestos: cuenta qué hace cada uno. node herramientas/sueno-noche.mjs . 2026 2 (carpeta, semilla, días).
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
 const P0=[];{let c=null;for(let y=20;y<S.grid.h-20&&!c;y++)for(let x=20;x<S.grid.w-20;x++){let ok=1;for(let b=-6;b<=6&&ok;b+=2)for(let a=-6;a<=6;a+=2)if(!S.grid.passable(x+a,y+b)){ok=0;break}if(ok&&Math.hypot(x-S.grid.w/2,y-S.grid.h/2)<S.grid.h*.35){c=[x,y];break}}S.__c=c;for(let q=0;q<8;q++)P0.push(S.summon(c[0]+q%4,c[1]+(q>>2)))}
 const A={},was=new Map();const N=dias*3600/20;
 const put=(id,e,sl,x)=>{const a=A[id]??={n:0,sl:0,naps:0,en:0,sue:0,rest:0,puff:0,night:0,nsl:0};a.n++;if(sl){a.sl++;if(!was.get(e))a.naps++}was.set(e,sl);if(S.clock.isNight){a.night++;if(sl)a.nsl++}a.en+=x[0];a.sue+=x[1];if(x[2])a.rest++;if(x[3])a.puff++};
 for(let i=0;i<N;i++){S.simulate(20);for(const e of w.query('Species','Health','Needs','Brain')){const n=w.get(e,'Needs'),b=w.get(e,'Brain');put(w.get(e,'Species').id,e,b.asleep,[n.energy,n.sleep??-1,b.resting,n.puff])}
  for(const c of S.grid.critters)if(!c.gone)put('c:'+c.k,c.e,dozing(c),[c.ve??1,c.vs??-1,0,0])}
 const out={};for(const k in A){const a=A[k],d=a.n/180;out[k]=[+(a.sl/a.n*24).toFixed(1)+'h',+(a.naps/d).toFixed(1)+' veces/dia','noche '+Math.round(a.nsl/a.night*100)+'%','E '+(a.en/a.n).toFixed(2),'S '+(a.sue/a.n).toFixed(2),'echado '+Math.round(a.rest/a.n*100)+'%','sinaliento '+(a.puff/a.n*100).toFixed(1)+'%'].join(' ')}
 while(!(S.clock.hour>22&&S.clock.hour<22.4))S.simulate(20);
 const c=S.__c,land=()=>{for(;;){const x=c[0]+(Math.random()*16-8|0),y=c[1]+(Math.random()*16-8|0);if(S.grid.passable(x,y))return[x,y]}};
 const g=()=>Math.random();g.gauss=()=>0;
 const P=['human','human','cow','deer','rabbit','chicken','gorilla'].map(id=>{const[x,y]=land();return[id,id==='human'?S.summon(x,y):spawnAnimal(w,g,id,x,y,{ageFrac:.3})]}),L=[];
 for(const m of [['human','VECINO']])P.push([m[1],P0.find(e=>w.has(e,'Brain'))]);
 for(let k=0;k<14;k++){S.simulate(k<4?30:120);L.push(S.clock.hour.toFixed(1)+' '+P.map(([id,e])=>w.has(e,'Needs')&&w.has(e,'Brain')?id+':'+(w.get(e,'Brain').asleep?'DUERME ':'')+w.get(e,'Brain').label+' s'+(w.get(e,'Needs').sleep??0).toFixed(2)+' e'+w.get(e,'Needs').energy.toFixed(2):id+':-').join(' | '))}
 const keep=k=>k==='human';for(const k in out)if(!keep(k))delete out[k];return{out,L,dead:JSON.stringify(S.stats.deathsOf?.human??{})}},+dias);
for(const k in r.out)console.log(k.padEnd(14),r.out[k]);console.log(r.L.join('\n'));console.log('ERR',errs.length,errs.slice(0,4));await nav.close();s.close();
