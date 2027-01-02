// Busca animales que huyen y no avanzan junto a la montaña (v910). Suelta cansados al pie de los paredones, con un cazador al lado, y anota a los que pasan 120 pasos o más
// queriendo caminar sin alejarse 0,8 casillas, con el recorrido de cada uno. Pocos casos cortos son normales: el cazador encima también lo frena.
//   node herramientas/trabados-montana.mjs [SEMILLA] [CUANTOS] [PASOS] [ESPECIE] [CAZADOR]      RAIZ=otra/carpeta compara con otra versión del juego
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ=process.env.RAIZ??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), seed=+(process.argv[2]??11), N=+(process.argv[3]??60), T=+(process.argv[4]??400), sp=process.argv[5]??'moose',FOE=process.argv[6]??'wolf';
const M={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const srv=http.createServer(async(q,r)=>{try{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const d=await readFile(path.join(RAIZ,p));r.writeHead(200,{'content-type':M[path.extname(p)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>srv.listen(0,'127.0.0.1',o));const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:500,height:400}});
pag.on('pageerror',e=>console.log('ERR',e.stack));
await pag.addInitScript(s=>{window.claude={hot:{data:{seed:s}}}},seed);await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing&&__sb.grid?.critters,null,{timeout:60000});
const r=await pag.evaluate(async({N,T,sp,FOE})=>{const S=__sb,w=S.world,g=S.grid,H=g.height;S.clock.speed=0;window.requestAnimationFrame=()=>0;S.simulate(3);
 const {spawnAnimal}=await import('/src/entities/spawn.js');const grid0=p=>{const i=(p.y+.35|0)*g.w+(p.x|0);return 'c'+H.cliff[i]+' up'+(H.up.get(i)?.map(a=>a.toFixed(1)).join()??'-')+' f'+H.sx[i].toFixed(2)+','+H.sy[i].toFixed(2)};const SO=await import('/src/world/solid.js');
 const tr=[];for(let i=0;i<g.w*g.h;i++)if(H?.near[i]&&!H.cliff[i]&&g.passable(i%g.w,(i/g.w)|0,false))if([0,1,-1,g.w,-g.w].some(d=>g.ore?.[i+d]))tr.push(i);
 const rng=(await import('/src/core/rng.js')).makeRng(5),mine=[];let proto=null;for(const e of w.query('Species','Mover','Needs'))if(w.get(e,'Species').id===sp){proto=e;break}
 for(let k=0;k<N;k++){const i=tr[(rng()*tr.length)|0];let e;try{e=spawnAnimal(w,rng,sp,i%g.w,(i/g.w)|0)}catch(x){return 'spawn '+x.stack+spawnAnimal.toString().slice(0,300)}mine.push(e)}
 const st=new Map(),out=[];let tot=0,far=0;const foes=[];
 if(FOE!=='no')for(const e of mine){const p=w.get(e,'Position');let put=null;for(let k=0;k<40&&!put;k++){const x=Math.floor(p.x+(rng()*6-3)),y=Math.floor(p.y+(rng()*6-3));if(g.passable(x,y,false)&&(x!==Math.floor(p.x)||y!==Math.floor(p.y)))put=[x,y]}if(put)foes.push(spawnAnimal(w,rng,FOE,...put))}
 for(let t=0;t<T;t+=5){
  for(const e of [...mine,...foes]){if(!w.has(e,'Needs'))continue;const n=w.get(e,'Needs');n.hunger=n.thirst=.8;if(mine.includes(e)){n.energy=0;n.wind=Math.min(n.wind,.02);n.puff=true;n.sleep=.15;w.get(e,'Health').hp=w.get(e,'Health').max}}
  S.simulate(5);
  for(const e of mine){if(!w.has(e,'Mover')||!w.has(e,'Health')||w.has(e,'Carcass'))continue;const m=w.get(e,'Mover'),p=w.get(e,'Position'),b=w.get(e,'Brain');let q=st.get(e);if(!q)st.set(e,q={x:p.x,y:p.y,n:0,log:[]});
   const mov=m.path.length&&!b.asleep&&!b.inDen;
   if(b.asleep||Math.hypot(p.x-q.x,p.y-q.y)>.8){q.x=p.x;q.y=p.y;q.n=q.go=q.fz=0}else{q.n+=5;if(q.n===5)q.tr=[];q.tr?.push([S.clock.tick,p.x.toFixed(2),p.y.toFixed(2),m.path.length,m.path.slice(0,2).join(';'),'->'+m.path.at(-1)?.join(),m.vx?.toFixed(3),m.vy?.toFixed(3),m.run?'run':'',b.hes?'hes':'',b.aware?[b.aware.x?.toFixed(1),b.aware.y?.toFixed(1)].join():'',b.job?.type,b.job?.label,b.job?.at??'',grid0(p)].join(' '));if(mov)q.go+=5;if(mov&&!b.hes&&Math.hypot(m.vx,m.vy)<.003)q.fz=(q.fz??0)+5;if(q.n>=120&&q.go>q.n*.7){far+=5;if(!q.said){q.said=1;tot++}q.last=[e,S.clock.tick,'dur',q.n,'go',q.go,'quieto',q.fz,b.job?.type,p.x.toFixed(2),p.y.toFixed(2),JSON.stringify(m.path.slice(0,2)),JSON.stringify(SO.touching(g,w,p.x,p.y+.35,.3)?.k),JSON.stringify(m.sol)].join(' ')+'\n'+q.tr.filter((_,k)=>k%2==0).join('\n')}}}
 }
 for(const q of st.values())if(q.last)out.push(q.last);
 out.push('trabados '+tot+' pasos '+far);
 const jobs={};for(const e of mine)if(w.has(e,'Brain')){const j=w.get(e,'Brain').job?.type;jobs[j]=(jobs[j]??0)+1}
 return {near:tr.length,tot,jobs,out:[...out.slice(0,9),out.at(-1)]}},{N,T,sp,FOE});
console.log(typeof r==='string'?r:JSON.stringify({...r,out:0}));for(const l of r.out??[])console.log(l);await nav.close();srv.close();
