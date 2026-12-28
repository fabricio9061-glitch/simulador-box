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
pg.on('pageerror',e=>console.log('ERR',e.message,e.stack)); pg.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.location().url))console.log('CON',m.text())});
await pg.addInitScript(()=>{localStorage.setItem('simuladorbox.shaders','0');window.claude={hot:{data:{seed:2026}}};
 const pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window);window.__fake=null;performance.now=()=>window.__fake??pn();window.requestAnimationFrame=f=>window.__fake!=null?0:raf(f);});
await pg.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pg.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
const v=(await readFile(RAIZ+'/index.html','utf8')).match(/main\.js\?v=(\d+)/)[1];
await pg.evaluate(async({scene,zoom})=>{
 const S=__sb;S.clock.speed=0;window.__fake=performance.now();S.simulate(1);
 const {spawnAnimal}=await import('/src/entities/spawn.js');const {SPECIES}=await import('/src/data/species.js');
 const w=S.world,g=S.grid,m=S.map;
 if(scene.phase!=null){const c=await import('/src/core/calendar.js?v='+scene.v);while(c.phaseOf(S.clock.tick)!==scene.phase)S.clock.tick+=300;}
 while((S.clock.tick%3600)/3600*24<+(scene.hour??10)||(S.clock.tick%3600)/3600*24>+(scene.hour??10)+1)S.clock.tick++;
 // claro de sabana
 let c=null;const ok=(x,y)=>g.passable(x,y)&&!g.tree[y*g.w+x]&&m.bio[y*m.W+x]===m.bio[c0];let c0;
 const {B}=await import('/src/world/biomes.js').catch(()=>({}));
 let best=-1;for(let y=12;y<m.H-12;y+=2)for(let x=14;x<m.W-14;x+=2){c0=y*m.W+x;const e=w.query('Species');let n=0;for(let j=-5;j<=5;j++)for(let i=-9;i<=9;i++)if(g.inside(x+i,y+j)&&ok(x+i,y+j))n++;const sav=[...w.query('Species')].some(q=>w.get(q,'Species').id==='lion'&&m.bio[Math.floor(w.get(q,'Position').y)*m.W+Math.floor(w.get(q,'Position').x)]===m.bio[c0]);if(sav&&!scene.meadow)n+=40;if(scene.meadow){if(m.bio[c0]!==B?.meadow)n-=400;if((g.termites??g.mounds??[]).some?.(h=>Math.hypot(h.x-x,h.y-y)<9))n-=60;}if(n>best){best=n;c=[x+.5,y+.5];}}
 for(const e of [...w.query('Species','Position')]){const p=w.get(e,'Position');if(Math.hypot(p.x-c[0],p.y-c[1])<30||w.get(e,'Species').id==='lion')w.destroy?.(e)??w.remove?.(e);}
 if(scene.clear)for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++)if(Math.hypot(x-c[0],(y-c[1])*1.5)<scene.clear){const i=y*g.w+x;g.tree[i]=0;if(g.berries)g.berries[i]=0;}
 const rng=(()=>{let q=scene.seed??7;return()=>(q=(q*16807)%2147483647)/2147483647})();rng.gauss=(m=0,s=1)=>m+s*(rng()+rng()+rng()+rng()-2); if(scene.rand!==false)Math.random=(()=>{let q=99;return()=>(q=(q*16807)%2147483647)/2147483647})();
 const E=[];for(const a of scene.who){const e=spawnAnimal(w,rng,a.id,Math.floor(c[0]+a.x),Math.floor(c[1]+a.y),{sex:a.sex,ageFrac:a.age??.35});const b=w.get(e,'Brain');b.eth??={};if(a.pride!==undefined)b.eth.pride=a.pride;if(a.roam)b.eth.roam=1;const n=w.get(e,'Needs');n.hunger=a.hunger??.9;n.thirst=1;n.energy=1;if(a.bold!=null)w.get(e,'Genes').mind.bold=a.bold;if(a.nervous!=null)w.get(e,'Genes').mind.nervous=a.nervous;w.get(e,'Position').face=a.x<0?1:-1;E.push(e);}
 const X=[];if(scene.beasts){const J=await import('/src/world/jaguars.js'),P=await import('/src/world/polar-bears.js'),Z=await import('/src/world/seals.js'),M=await import('/src/world/critter-mind.js');
  g.critters=g.critters.filter(q=>Math.hypot(q.x-c[0],q.y-c[1])>25);const make={jaguar:(s,x,y,o)=>J.newJaguar(rng,x,y,{sex:s,...o}),polar:(s,x,y,o)=>P.newPolar(s,x,y,rng,o),seal:(s,x,y,o)=>Z.newSeal(s,x,y,rng,o)};
  for(const a of scene.beasts){const o=make[a.k](a.sex??'M',c[0]+a.x,c[1]+a.y,{s:a.k==='seal'?'rest':'walk',face:a.x<0?1:-1});g.critters.push(o);M.adopt(w,o,g.critters,S.clock.tick);if(a.bold!=null)M.mindOfC(o).bold=a.bold;if(a.nervous!=null)M.mindOfC(o).nervous=a.nervous;Object.assign(o,{tx:o.x,ty:o.y,hx:o.x,hy:o.y,t:9999,vf:a.vf??.9},a.set);X.push(o);}
  const who=k=>typeof k==='string'?X[+k.slice(1)]:E[k],key=x=>typeof x==='number'?x:x.e;
  for(const [a,b,why] of scene.rage??[])who(a).ire={foe:key(who(b)),v:1.5,fear:0,why:why??'rival',kid:null,care:0,at:S.clock.tick,hurt:0,told:200};
  for(const [a,b,kind] of scene.chase??[]){const q=who(b);Object.assign(who(a),{prey:typeof q==='number'?{e:q,kind}:{c:q,kind},s:'stalk',t:900,vf:.3});}}
 // scene.beasts: criaturas (jaguar, polar, seal) · rage: [[enojada, con quién, por qué]] (sin porqué: 'rival', solo entre dos de la misma especie) · chase: [['c0', presa, clase]]; 'c0' es la primera criatura, 0 el primer animal de who
 if(scene.arena){const A=await import('/src/world/arena.js?v='+scene.v);for(const e of [...w.query('Species')])w.destroy?.(e)??w.remove?.(e);g.critters.length=0;g.tree.fill(0);g.berries.fill(0);A.startArena(w,g,rng,{sides:scene.arena,mode:'end'},S.clock.tick);for(const f of g.arena.list)f.c?X.push(f.c):E.push(f.e);}   // scene.arena: los bandos del simulador de peleas, [[['jaguar',1]],[['bear',1]]]
 window.X=X;window.E=E;window.lab=scene.label;window.kids=!!scene.preg;window.C=c;const cam=S.cam;cam.z=zoom;window.aim=()=>{let x=0,y=0,n=0;for(const q of X)if(!q.gone){x+=q.x;y+=q.y;n++;}for(const e of (scene.follow??[0,1]).map(k=>E[k]))if(w.has(e,'Position')){const p=w.get(e,'Position');x+=p.x;y+=p.y;n++;}if(!n)return;x/=n;y/=n;window.ax=(window.ax??x)+(x-(window.ax??x))*.15;window.ay=(window.ay??y)+(y-(window.ay??y))*.15;cam.x=380-ax*6*cam.z;cam.y=260-ay*6*cam.z;};aim();
 for(const [k,m] of scene.mother??[])w.get(E[k],'Family').mother=E[m];for(const k of scene.dead??[]){const h=w.get(E[k],'Health');h.hp=0;h.cause='oso';}
 for(const [k,o] of Object.entries(scene.brain??{})){for(const n in o)if(o[n]?.foe!=null){o[n].foe=E[o[n].foe];if(o[n].until!=null)o[n].until+=S.clock.tick;}Object.assign(w.get(E[k],'Brain'),o);}   // scene.brain: lo que ya tiene en la cabeza (foe: el número de quien está en la escena)
 if(scene.preg){const R=await import('/src/systems/reproduction.js');for(const [m,d,n] of scene.preg){R.conceive(w,E[m],E[d],S.clock.tick);w.get(E[m],'Pregnancy').dueAt=S.clock.tick+n;}}   // [[madre, padre, en cuántos pasos pare]]
 for(const [a,b] of scene.ire??[])w.get(E[a],'Brain').ire={foe:E[b],v:1,fear:.1,why:'rival',kid:null,care:0,at:S.clock.tick,hurt:0,told:200};   // scene.ire: [[enojado, con quién]], dos machos que se cruzan
 if(scene.not)for(const e of E){const o=w.get(e,'Brain').cooldown??={};for(const n of scene.not)o[n]=1e12;}
 for(const [a,b] of scene.hunt??[]){const o=w.get(E[a],'Brain');o.packHunt={t:E[b],by:E[a],until:S.clock.tick+900};o.cooldown={PawFish:1e12,RaidHive:1e12};}if(scene.hunt)g.berries.fill(0);
 if(scene.cave){const ok=c=>g.passable(c.x-1,c.y+1)&&g.passable(c.x+1,c.y+1)&&g.passable(c.x,c.y+1),k=Math.max(0,g.caves.findIndex(ok)),q=g.caves[k],K=await import('/src/world/bear-cave.js');let o=K.caveDen(g,k);
  if(!o)(g.bearDens??=[]).push(o={id:K.caveId(k),cave:k,x:q.x,y:q.y,name:q.name,prog:1,dmg:0,bed:0,owner:null,dug:S.clock.tick,used:S.clock.tick,births:0,log:[],told:1});
  for(const e of [...w.query('Species','Position')]){const p=w.get(e,'Position');if(!E.includes(e)&&Math.hypot(p.x-o.x,p.y-o.y)<25)w.destroy?.(e)??w.remove?.(e);}
  o.owner=E[1];w.get(E[1],'Brain').osera=o.id;E.slice(0,2).forEach((e,i)=>{const p=w.get(e,'Position');p.x=o.x+.5+(i?1:-1);p.y=o.y+1.45;w.get(e,'Brain').duel={foe:E[1-i],den:o.id,lead:!i,side:i?1:-1,until:S.clock.tick+1500,...(i?{}:{stage:'face',t:scene.talk??60,value:.9})};});window.ax=window.ay=undefined;}   // dos osos en la boca de una cueva: el segundo es el dueño

 // scene.preg: partos (world/birth.js); las crías se suman solas a lo que imprime
 // scene.phase: el cuarto del año (2: el celo) · scene.hunt: [[cazador, presa]] · scene.skip: cuántos cuadros pasan sin dibujar al principio
 document.querySelectorAll('body > *:not(#stage)').forEach(e=>{});S.clock.speed=1;
},{scene:{v,...JSON.parse(await readFile(scene,'utf8'))},zoom});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});let last='';const skip=JSON.parse(await readFile(scene,'utf8')).skip??0;
for(let i=0;i<frames;i++){
 const r=await pg.evaluate(({i,shot,mute})=>{const S=__sb,w=S.world;__fake+=1000/30;const n=S.clock.advance(1000/30);if(n)S.simulate(n);if(window.kids&&i%15===0)for(const o of w.query('Family','Brain'))if(E.includes(w.get(o,'Family').mother)&&!E.includes(o))E.push(o);aim();if(!mute)S.draw();
  const t=E.map(e=>{if(!w.has(e,'Brain'))return w.has(e,'Carcass')?'carc':'-';const b=w.get(e,'Brain'),j=b.job,p=w.get(e,'Position');const I=window.lab&&b.ire;return `${I?`[enojo ${I.v.toFixed(1)} miedo ${I.fear.toFixed(1)} ${I.why}] `:''}${j?.type}${window.lab?"("+(j?.label??"")+")":""}:${j?.stage??''}:${j?.move??''}${w.get(e,'Mover').path.length?'>':''}${w.has(e,'Carcass')?'X':''} hp${w.get(e,'Health')?.hp?.toFixed(0)}`}).concat(X.map(c=>c.gone?`${c.k} -`:`${c.k} ${c.s} ${c.clash?.stage??c.wrath?.st??''} ${c.spo?c.spo.st+':'+(c.spo.move??''):''} vida ${(c.vh??1).toFixed(2)}`)).join(' | ');
  if(!shot)return{t};const cv=document.createElement('canvas');cv.width=760;cv.height=480;const k=cv.getContext('2d');for(const q of document.querySelectorAll('canvas'))if(q.offsetWidth>600&&q.offsetHeight>400)k.drawImage(q,0,0,760,480);return{t,tick:S.clock.tick,j:cv.toDataURL('image/jpeg',.9)}},{i,shot:i>=skip&&i%every===0,mute:i<skip-60});
 if(r.t!==last){console.log(i,r.t);last=r.t}
 if(r.j)fs.writeFileSync(`${out}/${String(i).padStart(5,'0')}.jpg`,Buffer.from(r.j.split(',')[1],'base64'));
}
await nav.close();srv.close();
