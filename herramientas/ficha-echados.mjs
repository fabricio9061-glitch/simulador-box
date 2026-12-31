// La ficha del que está echado, sentado o arriba de un témpano: node herramientas/ficha-echados.mjs carpeta [semilla]. Le pone la tarea a cada uno y saca foto de la escena.
import http from 'node:http';import path from 'node:path';import {readFile,mkdir} from 'node:fs/promises';import {createRequire} from 'node:module';
async function abrir(RAIZ,seed,vp={width:1100,height:800}){const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const nav=await chromium.launch(),p=await nav.newPage({viewport:vp,locale:'es-UY'});const malo=[];p.on('pageerror',x=>{malo.push(x.stack);console.log(x.stack)});
await p.addInitScript(d=>{window.claude={hot:{data:d}}},{seed:+seed,size:1,fauna:1});await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing&&__sb.grid?.critters,null,{timeout:120000});
await p.evaluate(()=>{__sb.clock.speed=0;
 const urls=performance.getEntriesByType('resource').map(r=>r.name);window.mod=n=>import(urls.find(u=>u.includes('/src/'+n+'.js'))??('/src/'+n+'.js'));});
return{p,malo,fin:async()=>{await nav.close();s.close()}}}
const [dir='/tmp/ficha-echados',semilla='2026']=process.argv.slice(2);await mkdir(dir,{recursive:true});const {p,malo,fin}=await abrir('.',+semilla,{width:900,height:620});
await p.evaluate(()=>localStorage.setItem('simuladorbox.panelOpen','1'));
const foto=async n=>{await p.waitForTimeout(500);const c=await p.$('.cscene');if(c)await c.screenshot({path:`${dir}/${n}.png`});else console.log('sin escena',n)};
// oso y foca en tempano
for(const k of ['polar','seal'])console.log(k,await p.evaluate(async k=>{const S=__sb,g=S.grid,b=g.critterState.bergs?.sort((a,c)=>c.r-a.r)[0],c=g.critters.find(c=>c.k===k&&!c.gone&&!c.young);if(!b||!c)return [!!b,!!c];c.x=b.x;c.y=b.y;c.s='rest';c.wk=true;c.under=0;S.select(null,{k:'critter',o:c});S.ficha();return 'ok'},k)),await foto(k);
await p.evaluate(()=>{const S=__sb,c=S.grid.critters,m=[...S.world.query('Species','Position')].map(e=>[S.world.get(e,'Species').id,S.world.get(e,'Position')]).find(q=>q[0]==='cow')[1];S.summon(m.x+3|0,m.y|0);S.summon(m.x+5|0,m.y|0)});
for(const [id,type,ex] of [['cow','Loaf',{}],['lion','PrideRest',{lie:1}],['gorilla','Loaf',{}],['person','Repose',{sit:true,act:'repose'}],['person','Loaf',{}]])console.log(id,type,await p.evaluate(([id,type,ex])=>{const S=__sb,w=S.world??S.w;const e=[...w.query('Species','Brain','Health')].find(e=>(id==='person'?w.has(e,'Person'):w.get(e,'Species').id===id)&&!w.has(e,'Carcass'));if(e==null)return 'no hay';const b=w.get(e,'Brain');b.asleep=false;b.resting=true;b.job={type,...ex};w.get(e,'Mover').path=[];S.select(e);S.ficha();return 'ok'},[id,type,ex])),await foto(id+type);
console.log(malo.length);await fin();
