// Mide cómo crecen las aldeas: node herramientas/medir-aldeas.mjs REPO SEMILLA DIAS 8,6,4 salida.json  (unos 45 s reales por día de juego)
// Suelta grupos de esa cantidad de aldeanos lejos entre sí y anota por día y por pueblo casas, planos, comida, animales, en qué trabajan (jobs) y por qué no
// hay hijos (blk). Guarda además una partida por día (salida.json.snapN).
import http from 'node:http';import path from 'node:path';import {readFile,writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias,grupos,sal]=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const base=`http://127.0.0.1:${s.address().port}/`;
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];pag.on('pageerror',e=>errs.push(String(e)));
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(base+'?jugar&sprites=2d');await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
const sitios=await pag.evaluate(async gs=>{
  const S=__sb;S.clock.speed=0;window.requestAnimationFrame=()=>0;const g=S.grid,W=g.w,H=g.h;
  // el módulo que usa el juego
  const c=[];for(let y=8;y<H-8;y+=2)for(let x=8;x<W-8;x+=2){let n=0;for(let b=-7;b<=7;b+=1)for(let a=-7;a<=7;a+=1){const k=(y+b)*W+x+a;if(g.inside(x+a,y+b)&&g.passable(x+a,y+b)&&[4,5,6].includes(S.map.bio[k]))n++}if(n>150)c.push([n,x,y])}
  c.sort((a,b)=>b[0]-a[0]);const out=[];
  for(const min of [50,42,36,30]){for(const[,x,y]of c){if(out.length>=gs.length)break;if(out.every(q=>Math.hypot(q[0]-x,q[1]-y)>=min))out.push([x,y])}}
  out.forEach(([x,y],k)=>{for(let i=0;i<gs[k];i++)S.summon(x+i%3,y+(i/3|0))});
  window.__m={blk:{},men:{},evt:[],known:new Map(),jobs:{}};
  const M=window.__m;
  const imp=async p=>await import(p);
  const url=(await (await fetch('src/main.js')).text()).match(/from '(\.\/systems\/reproduction\.js[^']*)'/)[1];
  M.R=await imp(new URL('src/'+url.slice(2),location.href).href);
  M.V=await imp(new URL('src/ai/vitality.js',location.href).href);
  M.H=await imp(new URL('src/world/housing.js',location.href).href);
  M.sample=()=>{const w=S.world,tick=S.clock.tick,now=new Set();
    for(const e of w.query('Person','Health')){now.add(e);const hv=w.get(e,'Home')?.village??0,a=w.get(e,'Age').ticks/3600,n=w.get(e,'Needs'),h=w.get(e,'Health'),sx=w.get(e,'Sex').sex;
      const old=M.known.get(e);M.known.set(e,{v:hv,a,sx,h:n.hunger,hp:h.hp,cause:h.cause,job:w.get(e,'Brain').job?.type,name:w.get(e,'Person').name,mom:w.get(e,'Family').mother});
      if(!old&&a<2)M.evt.push({d:tick/3600,t:'nace',v:hv});
      const bag=M.blk[hv]??={},inc=k=>bag[k]=(bag[k]??0)+1;const J=M.jobs[hv]??={};
      if(a>=20){const j=w.get(e,'Brain').job?.type??'-';J[j]=(J[j]??0)+1}
      if(a<20)continue;
      if(sx==='F'){let p=w.get(e,'Family').partner;inc('_mujer');
        if(w.has(e,'Pregnancy')){inc('embarazada');continue}
        if((w.get(e,'Breeding')?.restUntil??0)>tick){inc('descanso');continue}
        if(p==null||!w.has(p,'Health')){inc('sinPareja');continue}
        const home=w.get(e,'Home');if(home.hut==null||!w.has(home.hut,'Structure')){inc('sinCasa');continue}
        if(!M.R.roomForBaby(w,e,tick)){inc('sinCama');continue}
        if(n.hunger<0.6){inc('hambre<.6');continue}if(n.energy<0.3){inc('cansada');continue}if(h.hp<h.max*.7){inc('herida');continue}
        if(!M.R.canBreed(w,e,tick)){inc('estres/otro');continue}
        if(!M.R.canBreed(w,p,tick)){const q=w.get(p,'Needs');inc('él:'+(q.hunger<0.6?'hambre':q.energy<0.3?'cansado':'otro'));continue}
        const P=w.get(e,'Position'),Q=w.get(p,'Position');if(Math.hypot(P.x-Q.x,P.y-Q.y)>16){inc('lejos');continue}
        inc('LISTOS:'+(w.get(p,'Brain').job?.type??'-'));}
    }
    for(const[e,o]of M.known)if(!now.has(e)){M.known.delete(e);M.evt.push({d:+(tick/3600).toFixed(2),t:'muere',v:o.v,a:+o.a.toFixed(1),sx:o.sx,cause:o.cause,job:o.job,h:+o.h.toFixed(2)})}
  };
  M.day=()=>{const w=S.world,g=S.grid,out=[];const vs=S.village?[S.village,...(S.village.rivals??[])]:[];
    for(const v of vs){const id=v.id??0,st=v.storage!=null?w.get(v.storage,'Inventory'):null;let k=0,m=0,f=0,preg=0,hun=0;for(const e of w.query('Person','Health')){if((w.get(e,'Home')?.village??0)!==id)continue;hun+=w.get(e,'Needs').hunger;const a=w.get(e,'Age').ticks/3600;if(a<20)k++;else w.get(e,'Sex').sex==='M'?m++:f++;if(w.has(e,'Pregnancy'))preg++}
      let beds=0;for(const h of v.huts)if(w.has(h,'Structure'))beds+=w.get(h,'Structure').beds;const plan={};for(const i of g.planList)if(g.planOwner[i]===id)plan[g.plan[i]]=(plan[g.plan[i]]??0)+1;
      const pens=(g.pens??[]).filter(p=>Math.hypot(p.gate%g.w-v.center[0],(p.gate/g.w|0)-v.center[1])<40);let food=0;const it=st?.items??{};for(const q of ['berries','wheat','milk','meat','egg','bread','fish','honey','apple','orange','cherry','banana','date','coconut','olive'])food+=it[q]??0;
      let terr=0;for(const t of g.terr??[])if(t===id)terr++;let farm=[0,0,0,0,0];for(const i of g.farmList)if((g.maker[i]||0)-1===id)farm[g.farm[i]]++;
      const kinds={};for(const e of w.query('Structure')){const q=w.get(e,'Structure');if((q.village??0)===id)kinds[q.kind]=(kinds[q.kind]??0)+1}
      out.push({id,name:v.faction?.name,k,m,f,preg,hun:+(hun/Math.max(1,k+m+f)).toFixed(2),beds,huts:v.huts.length,plan,food,it:{...it},pens:pens.map(p=>[p.cows,p.cap]),terr,farm,kinds,goal:v.goal?.id,center:v.center})}
    let tame=0,liv=0;const wild={};for(const e of w.query('Species','Health')){const id=w.get(e,'Species').id;if(['cow','sheep','goat','chicken','pig','boar'].includes(id))wild[id]=(wild[id]??0)+1;if(w.has(e,'Livestock'))liv++}
    return{day:S.clock.tick/3600,v:out,liv,wild}};
  return out},grupos.split(',').map(Number));
console.log(semilla,'sitios',JSON.stringify(sitios));
const D=[];const FS=await import('node:fs');const t0=Date.now();
for(let d=0;d<+dias;d++){await pag.evaluate(()=>{for(let i=0;i<36;i++){__sb.simulate(100);__m.sample()}});const r=await pag.evaluate(()=>__m.day());D.push(r);
 console.log(`${semilla} d${d+1} ${(Date.now()-t0)/1000|0}s`,r.v.map(v=>`${v.name}:${v.m}h${v.f}m${v.k}n${v.preg?'+'+v.preg:''} hut${v.huts}/${v.beds} com${v.food} ham${v.hun} corr${v.pens.map(p=>p.join('/')).join(' ')||'-'} p${JSON.stringify(v.plan)}`).join(' | '),'gan',r.liv);
 const fin=await pag.evaluate(()=>({blk:__m.blk,evt:__m.evt,jobs:__m.jobs,log:[__sb.village,...(__sb.village?.rivals??[])].map(v=>v?.log)}));
  FS.writeFileSync(sal+'.snap'+(d+1),await pag.evaluate(()=>__sb.snapshot()));
 await writeFile(sal,JSON.stringify({semilla,D,...fin,errs}));}
await nav.close();s.close();
