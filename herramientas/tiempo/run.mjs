// node run.mjs CARPETA SEMILLA DIAS GRUPOS(8,6|0) SALIDA [size] [prof]
import http from 'node:http';import path from 'node:path';import fs from 'node:fs';import {createRequire} from 'node:module';
const [RAIZ,seed,dias,grupos,sal,size='1',desde='']=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{const d=fs.readFileSync(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch({args:['--js-flags=--expose-gc','--enable-precise-memory-info']}),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];
pag.on('pageerror',e=>errs.push(String(e.stack??e).slice(0,400)));
// azar repetible también para Math.random
await pag.addInitScript(([seed,size])=>{let a=(seed*2654435761)>>>0;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};window.claude={hot:{data:{seed,size}}}},[+seed,+size]);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:180000});
await pag.evaluate(()=>{__sb.clock.speed=0;window.requestAnimationFrame=()=>0;});
const load=desde?fs.readFileSync(desde,'utf8'):null; if(load) await pag.evaluate(t=>{__sb.load(t);__sb.clock.speed=0},load);
await pag.evaluate(async gs=>{
  const S=__sb,g=S.grid,W=g.w,H=g.h;window.TPD=(await import('/src/core/time.js')).TICKS_PER_DAY;
  const c=[];for(let y=8;y<H-8;y+=2)for(let x=8;x<W-8;x+=2){let n=0;for(let b=-7;b<=7;b++)for(let a=-7;a<=7;a++){const k=(y+b)*W+x+a;if(g.inside(x+a,y+b)&&g.passable(x+a,y+b)&&[4,5,6].includes(S.map.bio[k]))n++}if(n>150)c.push([n,x,y])}
  c.sort((a,b)=>b[0]-a[0]);const out=[];if(gs[0])for(const min of [50,42,36,30,20])for(const[,x,y]of c){if(out.length>=gs.length)break;if(out.every(q=>Math.hypot(q[0]-x,q[1]-y)>=min))out.push([x,y])}
  out.forEach(([x,y],k)=>{for(let i=0;i<gs[k];i++)S.summon(x+i%3,y+(i/3|0))});
  window.probe=()=>{const S=__sb,w=S.world,g=S.grid,n={},per={k:0,a:0,hun:0},v0=S.village,gen={};
    for(const e of w.query('Species','Health')){const id=w.get(e,'Species').id;n[id]=(n[id]??0)+1;if(id!=='human'){const G=w.get(e,'Family')?.generation??0;gen[id]=Math.max(gen[id]??0,G)}}
    for(const e of w.query('Person','Health')){w.get(e,'Age').ticks/TPD<20?per.k++:per.a++;per.hun+=w.get(e,'Needs').hunger}
    let b=0;for(const c of g.critters)if(!c.gone&&!c.dead&&c.k!=='stranded'){n[c.k]=(n[c.k]??0)+1}
    for(const c of g.bugs??[])if(!c.gone)n[c.k]=(n[c.k]??0)+1;
    const towns=v0?[v0,...(v0.rivals??[])]:[];let food=0,huts=0;for(const v of towns){huts+=v.huts?.length??0;const it=v.storage!=null?w.get(v.storage,'Inventory')?.items??{}:{};for(const q of ['berries','wheat','milk','meat','egg','bread','fish','honey','apple','orange','cherry','banana','date','coconut','olive'])food+=it[q]??0}
    let grass=0,gm=0;for(let i=0;i<g.grass.length;i++){const m=g.grassMax(i);if(m>0){gm+=m;grass+=g.grass[i]}}
    let ripe=0,sown=0;for(const i of g.farmList){if(g.farm[i]===4)ripe++;if(g.farm[i]===3)sown++}
    return {tick:S.clock.tick,n,per,gen,towns:towns.length,food:Math.round(food),huts,grass:+(grass/gm).toFixed(3),ripe,sown,log:(v0?.log??[]).length}};
},grupos.split(',').map(Number));
const out={RAIZ,seed:+seed,size:+size,grupos,rows:[]};const cdp=await pag.context().newCDPSession(pag);
const save=async()=>{out.errs=errs.slice(0,8);out.nerr=errs.length;const st=await pag.evaluate(()=>({births:__sb.stats.births,deaths:__sb.stats.deaths,deathsOf:__sb.stats.deathsOf,eth:Object.fromEntries(Object.entries(__sb.grid.eth??{}).slice(0,400))}));Object.assign(out,st);fs.writeFileSync(sal,JSON.stringify(out))};
out.rows.push({d:0,...await pag.evaluate(()=>probe())});
for(let d=1;d<=+dias;d++){
  let ms=0;const q=await pag.evaluate(()=>TPD);let left=q;const parts=[];
  while(left>0){const k=Math.min(300,left);const r=await pag.evaluate(k=>{const t=performance.now();__sb.simulate(k);return performance.now()-t},k);ms+=r;parts.push(r/k);left-=k}
  const p=await pag.evaluate(()=>{gc?.();return {...probe(),heap:Math.round(performance.memory.usedJSHeapSize/1e6)}});
  out.rows.push({d,ms:+(ms/q).toFixed(3),worst:+Math.max(...parts).toFixed(2),...p});await save();
  if(d%8===0&&process.env.SNAP)fs.writeFileSync(sal.replace('.json',`.d${d}.save`),await pag.evaluate(()=>__sb.snapshot()));
}
await save();await nav.close();s.close();console.log(sal,'ok',errs.length);
