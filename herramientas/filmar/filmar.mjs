// Filma una escena armada (dos o más animales en la sabana), con el reloj a mano: 30 cuadros por segundo de juego, sin depender de la compu.
//   node herramientas/filmar/filmar.mjs herramientas/filmar/duelo.json /tmp/duelo 450 12 6     escena, carpeta de salida (SE BORRA), cuadros, zoom, cada cuántos guarda uno
// Imprime cada cambio de tarea y de vida. Necesita Playwright (NODE_PATH=$(npm root -g) si está instalado global).
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import {readFile} from 'node:fs/promises'; import {createRequire} from 'node:module';
const RAIZ=process.env.ROOT??path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..'), {chromium}=createRequire(import.meta.url)('playwright');
const [scene,out,frames,zoom,every]=[process.argv[2],process.argv[3],+process.argv[4],+(process.argv[5]??6),+(process.argv[6]??1)];
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const srv=http.createServer(async(q,r)=>{try{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));const d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(k=>srv.listen(0,'127.0.0.1',k));
const nav=await chromium.launch(), pg=await nav.newPage({viewport:{width:760,height:480},deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('ERR',e.stack)); pg.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.location().url))console.log('CON',m.text())});
await pg.addInitScript(()=>{localStorage.setItem('simuladorbox.shaders','0');window.claude={hot:{data:{seed:2026}}};
 const pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window);window.__fake=null;performance.now=()=>window.__fake??pn();window.requestAnimationFrame=f=>window.__fake!=null?0:raf(f);});
await pg.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pg.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
const v=(await readFile(RAIZ+'/index.html','utf8')).match(/main\.js\?v=(\d+)/)[1];
await pg.evaluate(async({scene,zoom})=>{
 const S=__sb;S.clock.speed=0;window.__fake=performance.now();S.simulate(1);
 const {spawnAnimal}=await import('/src/entities/spawn.js');const {SPECIES}=await import('/src/data/species.js');
 const w=S.world,g=S.grid,m=S.map;
 while((S.clock.tick%3600)/3600*24<+(scene.hour??10)||(S.clock.tick%3600)/3600*24>+(scene.hour??10)+1)S.clock.tick++;
 // claro de sabana
 let c=null;const ok=(x,y)=>g.passable(x,y)&&!g.tree[y*g.w+x]&&m.bio[y*m.W+x]===m.bio[c0];let c0;
 const {B}=await import('/src/world/biomes.js').catch(()=>({}));
 let best=-1;for(let y=12;y<m.H-12;y+=2)for(let x=14;x<m.W-14;x+=2){c0=y*m.W+x;const e=w.query('Species');let n=0;for(let j=-5;j<=5;j++)for(let i=-9;i<=9;i++)if(g.inside(x+i,y+j)&&ok(x+i,y+j))n++;const sav=[...w.query('Species')].some(q=>w.get(q,'Species').id==='lion'&&m.bio[Math.floor(w.get(q,'Position').y)*m.W+Math.floor(w.get(q,'Position').x)]===m.bio[c0]);if(sav)n+=40;if(n>best){best=n;c=[x+.5,y+.5];}}
 for(const e of [...w.query('Species','Position')]){const p=w.get(e,'Position');if(Math.hypot(p.x-c[0],p.y-c[1])<30||w.get(e,'Species').id==='lion')w.destroy?.(e)??w.remove?.(e);}
 if(scene.clear)for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++)if(Math.hypot(x-c[0],(y-c[1])*1.5)<scene.clear){const i=y*g.w+x;g.tree[i]=0;if(g.berries)g.berries[i]=0;}
 const rng=(()=>{let q=scene.seed??7;return()=>(q=(q*16807)%2147483647)/2147483647})();rng.gauss=(m=0,s=1)=>m+s*(rng()+rng()+rng()+rng()-2); if(scene.rand!==false)Math.random=(()=>{let q=99;return()=>(q=(q*16807)%2147483647)/2147483647})();
 const E=[];for(const a of scene.who){const e=spawnAnimal(w,rng,a.id,Math.floor(c[0]+a.x),Math.floor(c[1]+a.y),{sex:a.sex,ageFrac:a.age??.35});const b=w.get(e,'Brain');b.eth??={};if(a.pride!==undefined)b.eth.pride=a.pride;if(a.roam)b.eth.roam=1;const n=w.get(e,'Needs');n.hunger=a.hunger??.9;n.thirst=1;n.energy=1;if(a.bold!=null)w.get(e,'Genes').mind.bold=a.bold;if(a.nervous!=null)w.get(e,'Genes').mind.nervous=a.nervous;w.get(e,'Position').face=a.x<0?1:-1;E.push(e);}
 window.E=E;window.C=c;const cam=S.cam;cam.z=zoom;window.aim=()=>{let x=0,y=0,n=0;for(const e of (scene.follow??[0,1]).map(k=>E[k]))if(w.has(e,'Position')){const p=w.get(e,'Position');x+=p.x;y+=p.y;n++;}if(!n)return;x/=n;y/=n;window.ax=(window.ax??x)+(x-(window.ax??x))*.15;window.ay=(window.ay??y)+(y-(window.ay??y))*.15;cam.x=380-ax*6*cam.z;cam.y=260-ay*6*cam.z;};aim();
 document.querySelectorAll('body > *:not(#stage)').forEach(e=>{});S.clock.speed=1;
},{scene:JSON.parse(await readFile(scene,'utf8')),zoom});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});let last='';
for(let i=0;i<frames;i++){
 const r=await pg.evaluate(({i,shot})=>{const S=__sb,w=S.world;__fake+=1000/30;const n=S.clock.advance(1000/30);if(n)S.simulate(n);aim();S.draw();
  const t=E.map(e=>{if(!w.has(e,'Brain'))return w.has(e,'Carcass')?'carc':'-';const b=w.get(e,'Brain'),j=b.job,p=w.get(e,'Position');return `${j?.type}:${j?.stage??''}:${j?.move??''}${w.get(e,'Mover').path.length?'>':''}${w.has(e,'Carcass')?'X':''} hp${w.get(e,'Health')?.hp?.toFixed(0)}`}).join(' | ');
  if(!shot)return{t};const cv=document.createElement('canvas');cv.width=760;cv.height=480;const k=cv.getContext('2d');for(const q of document.querySelectorAll('canvas'))if(q.offsetWidth>600&&q.offsetHeight>400)k.drawImage(q,0,0,760,480);return{t,tick:S.clock.tick,j:cv.toDataURL('image/jpeg',.9)}},{i,shot:i%every===0});
 if(r.t!==last){console.log(i,r.t);last=r.t}
 if(r.j)fs.writeFileSync(`${out}/${String(i).padStart(5,'0')}.jpg`,Buffer.from(r.j.split(',')[1],'base64'));
}
await nav.close();srv.close();
