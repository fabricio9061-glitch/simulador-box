// Mide de qué muere cada especie sin aldeanos: node herramientas/medir-fauna.mjs REPO SEMILLA DIAS salida.json [especies,a,seguir]
// Anota por día cuántos hay y, de cada muerte de los animales grandes, con cuánta hambre y sed murió. De las especies elegidas guarda además
// (en low, qué hace a cada rato todo el que anda con el hambre por debajo de 0.12)
// cada tarea (cuánto duró, cómo terminó, cuánto comió y qué quiso hacer después): sirve para ver por qué uno con comida al lado no come.
// En need, de cada especie (también las criaturas chicas): cuántas veces se la miró, cuántas estaba con hambre (menos de 0,3), cuántas de esas con fruta
// o bayas a 12 casillas, y qué hacía. sinComer: hambrientos que a la vez no buscaban comida.
import http from 'node:http';import path from 'node:path';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias,sal,sigue='']=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const base=`http://127.0.0.1:${s.address().port}/`;
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:360,height:300},deviceScaleFactor:2});const errs=[];pag.on('pageerror',e=>errs.push(String(e)));pag.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(base+'?jugar&sprites=2d');await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});

await pag.evaluate(()=>{const c=__sb.clock;c.speed=0});
for(const [id,want] of sigue.split(',').map(q=>q.split(':'))){
 const r=await pag.evaluate(async([id,want])=>{const S=__sb,g=S.grid,w=S.world,{spawnAnimal}=await import(new URL('src/entities/spawn.js',location.href).href),{plantOf}=await import(new URL('src/world/harvest.js',location.href).href),{makeRng}=await import(new URL('src/core/rng.js',location.href).href);const rng=makeRng(5);
  const near=i=>{const x=i%g.w,y=i/g.w|0;let n=0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(!(a==0&&b==0)&&g.inside(x+a,y+b)){const j=i+a+b*g.w;if(g.tree[j]||g.lakeWet[j]||!g.passable(x+a,y+b))n++}return n};
  const L=want==='bush'?g.bushList:g.plantList.filter(i=>g.tree[i]&&plantOf(g,i)?.item===want.split('-')[0]);const i=[...L].filter(q=>S.map.bio[q]!==11&&S.map.bio[q]!==10).sort((a,b)=>near(a)-near(b))[0];if(i==null)return 'sin '+want;
  if(want==='bush')g.berries[i]=5;else if(/-suelo/.test(want)){g.fruit[i]=0;g.fallen[i]=6}else{g.fruit[i]=plantOf(g,i).max;g.fallen[i]=0}
  const x=i%g.w,y=i/g.w|0,e=spawnAnimal(w,rng,id,x+2,y+1,{ageFrac:.4});const n=w.get(e,'Needs');n.hunger=.4;n.thirst=1;n.energy=1;
  while(S.clock.hour<10||S.clock.hour>15)S.simulate(50),n.hunger=.4,n.energy=1,n.thirst=1;const p=w.get(e,'Position');p.x=x+2;p.y=y+1;w.get(e,'Mover').path=[];w.get(e,'Brain').job=null;w.get(e,'Brain').nextThink=0;w.get(e,'Brain').asleep=false;
  let k=0,T=[];for(;k<900;k++){S.simulate(1);if(!w.has(e,'Health'))return id+' murió';const j=w.get(e,'Brain').job;if(j?.type!==T.at(-1))T.push(j?.type);if(['EatBerries','Browse','EatBranch'].includes(j?.type)&&(j.next||j.at)&&j.near)break;n.hunger=Math.min(n.hunger,.4)}
  S.simulate(20);const j=w.get(e,'Brain').job;S.cam.zoom=5;S.select(null);const c=S.cam;window.__c=[x,y];return JSON.stringify([id,want,k,T.slice(0,6),j?.type,j?.label,Object.keys(c)])},[id,want]);
 console.log(r);await pag.evaluate(()=>{const c=__sb.cam,[x,y]=__c;c.z=8;c.x=180-(x+.5)*6*8;c.y=150-(y+.2)*6*8;});
 await pag.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];document.head.insertAdjacentHTML('beforeend','<style>body *{visibility:hidden!important}.solo{visibility:visible!important}</style>');c.classList.add('solo')});await pag.waitForTimeout(700);await pag.screenshot({path:sal+'/'+id+'-'+want+'.png'});}
console.log(errs.slice(0,4));await nav.close();s.close();
