// Por qué pasa hambre un pueblo: qué comida hay cerca, en qué andan los que tienen hambre, de día y de noche, y cómo termina cada uno.
//   node herramientas/hambre.mjs partida.json [pasos=3600]     (la partida sale de pueblos-grandes.mjs)
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const RAIZ=process.env.RAIZ??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[save,ticks]=process.argv.slice(2); const pw=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>(e?r.writeHead(404).end():r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)));});
await new Promise(o=>srv.listen(0,'127.0.0.1',o));
const nav=await pw.chromium.launch(),pag=await nav.newPage();pag.on('pageerror',e=>console.log(String(e.stack).slice(0,400)));pag.on('console',m=>{if(/^·/.test(m.text()))console.log(m.text())});
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:100000});
await pag.evaluate(s=>{__sb.load(s);__sb.clock.speed=0;window.requestAnimationFrame=()=>0},fs.readFileSync(save,'utf8'));
await pag.evaluate(async n=>{const S=__sb,w=S.world,g=S.grid,v=S.village,W=g.w,[cx,cy]=v.center;
 const supply=()=>{const o={};const add=(k,d,q)=>{const b=k+(d<15?'<15':d<30?'<30':d<50?'<50':'>50');o[b]=(o[b]??0)+q};for(let i=0;i<g.berries.length;i++){const d=Math.hypot(i%W-cx,(i/W|0)-cy);if(g.berries[i]>=1)add('bayas',d,g.berries[i]|0);if(g.fruit[i]>=1)add('fruta',d,g.fruit[i]|0);if(g.fallen[i]>=1)add('caida',d,g.fallen[i]|0);if(g.fish[i]>0)add('pez',d,1);if(g.farm[i]===4)add('maduro'+g.crop[i],d,1);}
  for(const e of w.query('Position','Species')){const k=w.get(e,'Species').id??w.get(e,'Species').name;const p=w.get(e,'Position');if(['rabbit','chicken','deer','sheep','goat','cow','pig','boar','moose'].includes(k)&&!w.has(e,'Carcass'))add(k,Math.hypot(p.x-cx,p.y-cy),1);}return JSON.stringify(o)};
 console.log('· centro '+cx+','+cy+' '+supply());
 const J={},JN={};let hun=0;
 for(let t=0;t<n;t++){S.simulate(1);if(t%20===0){const h=S.clock.tick%3600/3600,day=h>.27&&h<.8;for(const e of w.query('Person','Brain','Needs')){if((w.get(e,'Home')?.village??0)!==0||w.has(e,'Carcass'))continue;const q=w.get(e,'Needs');if(q.hunger>=.3)continue;const b=w.get(e,'Brain'),k=(b.job?.type??'-')+(b.job?.work?':'+b.job.work:'')+(w.get(e,'Age').ticks<4*3600?' (chico)':'');const O=day?J:JN;O[k]=(O[k]??0)+1}}
  if(t%900===899){const L=[...w.query('Person','Needs')].filter(e=>(w.get(e,'Home')?.village??0)===0&&!w.has(e,'Carcass'));console.log('· '+(S.clock.tick/3600).toFixed(2)+' hambre '+L.filter(e=>w.get(e,'Needs').hunger<.3).length+'/'+L.length+' low '+v.lowFood+' clima '+S.grid.weather+' '+supply())}
  if(t%50===0)await new Promise(r=>setTimeout(r));}
 const s=O=>{const T=Object.values(O).reduce((a,b)=>a+b,0);return Object.entries(O).sort((a,b)=>b[1]-a[1]).slice(0,28).map(([k,q])=>k+' '+Math.round(100*q/T)+'%').join(', ')};
 console.log('· DE DIA '+s(J));console.log('· DE NOCHE '+s(JN));
 for(const e of [...w.query('Person','Needs','Brain')].filter(e=>(w.get(e,'Home')?.village??0)===0&&w.get(e,'Needs').hunger<.3)){const p=w.get(e,'Position'),b=w.get(e,'Brain'),q=w.get(e,'Needs');console.log(`· ${w.get(e,'Person').name} ham ${q.hunger.toFixed(2)} sue ${q.sleep?.toFixed(2)} en ${q.energy.toFixed(2)} ${b.task} ${b.job?.type} "${b.label}" a ${Math.hypot(p.x-cx,p.y-cy)|0} hp ${w.get(e,'Health').hp|0} bolsa ${JSON.stringify(w.get(e,'Inventory')?.items)} crisis ${!!w.get(e,'Mood')?.break} enf ${!!w.get(e,'Sick')}`)}
},+ticks);await nav.close();srv.close();
