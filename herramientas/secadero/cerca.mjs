import http from 'node:http';import path from 'node:path';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
// Pone un secadero terminado en el pueblo con más casas de una partida, le da pescado y carne, juega 4800 pasos, dice quién va a colgar y saca capturas.
// node herramientas/secadero/cerca.mjs PARTIDA CARPETA   (la partida: un .snapN de medir-aldeas.mjs)
const RAIZ=process.cwd(),[PARTIDA,SAL]=process.argv.slice(2);const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:1100,height:750},deviceScaleFactor:1});pag.on('pageerror',e=>console.log('ERR',e.stack));
await pag.addInitScript(()=>{window.claude={hot:{data:{seed:11}}}});
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
const r=await pag.evaluate(async SNAP=>{const S=__sb;S.clock.speed=0;
  S.load(SNAP);await new Promise(o=>setTimeout(o,1500));S.clock.speed=0;const g=S.grid,w=S.world;
  const v=[S.village,...(S.village.rivals??[])].sort((a,b)=>b.huts.length-a.huts.length)[0];window.vv=v;const B=await import(new URL('src/world/build.js',location.href).href);
  const inv=w.get(v.storage,'Inventory').items;Object.assign(inv,{wood:30,fish:14,meat:12,berries:20});
  const [cx,cy]=v.center;let at=null;
  for(let r=4;r<14&&!at;r++)for(let a=0;a<24&&!at;a++){const x=Math.round(cx+r*Math.cos(a/24*6.283)),y=Math.round(cy+r*Math.sin(a/24*6.283));let ok=true;for(let b=-3;b<=2;b++)for(let c=-2;c<=2;c++){const i=(y+b)*g.w+x+c;if(!g.terrainPassable(x+c,y+b)||g.blocked[i]||g.farm[i]||g.built[i]||g.plan[i])ok=false}
    if(ok&&B.placePlan(g,x,y,20,v.id??0)){B.finishPlan(g,y*g.w+x);at=[x,y]}}
  window.at=at;window.TT=(await import(new URL("src/core/config.js",location.href).href).catch(()=>({}))).TILE??16;const log=[];const seen={};
  const rk=()=>[...w.query('Structure')].find(e=>w.get(e,'Structure').kind==='rack');window.rk=rk;
  return {at,v:v.id,tick:S.clock.tick,huts:v.huts.length}},await readFile(PARTIDA,'utf8'));
console.log(r);
const look=async(n,z=6)=>{await pag.evaluate(z=>{const S=__sb;S.cam.z=z;S.cam.x=innerWidth/2-(at[0]+.5)*TT*z;S.cam.y=innerHeight/2-(at[1]-.5)*TT*z;if(S.cam.follow)S.cam.follow=null;S.draw();S.draw()},z);await pag.waitForTimeout(400);await pag.screenshot({path:`${SAL}/${n}.png`})};
console.log(await pag.evaluate(()=>JSON.stringify([__sb.cam,Object.keys(__sb.cam)]).slice(0,300)));
let shot=0;
for(let k=0;k<120;k++){const o=await pag.evaluate(()=>{const S=__sb;S.simulate(40);const e=rk();const st=e!=null&&S.world.get(e,'Structure');const J=[...S.world.query('Person','Brain')].map(p=>[p,S.world.get(p,'Brain').job]).filter(([,j])=>j?.type==='Dry').map(([p,j])=>[p,j.phase,j.label,j.dir??null]);return {t:S.clock.tick,rack:e,why:st?.why,hang:st?.hang?.map(p=>p.k[0]+p.d.toFixed(2)+(p.wet?'w'+p.wet.toFixed(1):'')).join(' '),made:st?.made,J,wx:S.grid.weather,inv:S.world.get(vv.storage,'Inventory').items}});
 if(k%6===0||o.J.length)console.log(JSON.stringify(o).slice(0,420));
 if(o.J.some(j=>j[1]==='work')&&shot<2)await look('work'+shot++,9);
 if(k===0)await look('vacio');if(k===45)await look('medio');}
await look('fin');await pag.evaluate(()=>{__sb.select(rk())});await pag.waitForTimeout(600);await look('ficha',3);
await writeFile(SAL+'/snap.json',await pag.evaluate(()=>__sb.snapshot()));
console.log(await pag.evaluate(()=>JSON.stringify([vv.log?.slice(-8),Object.entries(__sb.grid.eth??{}).filter(([k])=>/seca/.test(k))])));
await nav.close();s.close();
