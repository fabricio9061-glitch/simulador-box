// Cuenta matas, árboles, tocones y madrigueras metidos en el campo, día por día: node herramientas/medir-estorbos.mjs REPO SEMILLA DIAS 10 salida.json [partida.snapN]
// Con una partida al final, sigue desde ella en vez de soltar aldeanos. Guarda la partida cada 4 días.
import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import FS from 'node:fs';import {createRequire} from 'node:module';
const [RAIZ,semilla,dias,n,sal,snap]=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];pag.on('pageerror',e=>{errs.push(String(e));console.log('ERR',e.stack)});
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
if(snap)await pag.evaluate(t=>__sb.load(t),FS.readFileSync(snap,'utf8'));
await pag.evaluate(n=>{const S=__sb;S.clock.speed=0;window.requestAnimationFrame=()=>0;const g=S.grid,W=g.w,H=g.h;let b=null,bn=-1;
 for(let y=10;y<H-10;y+=2)for(let x=10;x<W-10;x+=2){let c=0;for(let q=-8;q<=8;q++)for(let a=-8;a<=8;a++){const k=(y+q)*W+x+a;if(g.passable(x+a,y+q)&&[4,5,6].includes(S.map.bio[k]))c++}if(c>bn){bn=c;b=[x,y]}}
 for(let i=0;i<n;i++)S.summon(b[0]+i%3,b[1]+(i/3|0));
 window.__o=()=>{const w=S.world,v=S.village,id=v.id??0;const r={d:+(S.clock.tick/3600).toFixed(1),bush:0,tree:0,stump:0,hole:0,inb:0,farm:g.farmList.length,zoned:0,zdirty:0,
   ppl:[...w.query('Person')].length,ham:0,huts:v.huts?.length,stumps:v.stumps?.length,blk:v.clutterBlock,works:v.clutterWorks,where:[]};
  for(const i of g.farmList){if(g.farm[i]===1){r.zoned++;if(g.tree[i]||g.bush[i])r.zdirty++}}
  const holes=new Map((g.burrows??[]).map(o=>[o.y*W+o.x,o]));
  for(let i=W;i<g.farm.length-W;i++){let c=0;for(const d of [1,-1,W,-W,W+1,W-1,-W+1,-W-1])if(g.farm[i+d])c++;if(c<4||g.farm[i]>1)continue;
   const o=holes.get(i);const k=o?'hole':g.bush[i]?'bush':g.tree[i]?'tree':g.treeCutUntil[i]?'stump':null;if(!k)continue;r[k]++;r.where.push([k+(o?':'+o.sp:''),i%W,i/W|0,g.farm[i],c])}
  for(const o of holes.values())if(v.center&&Math.hypot(o.x-v.center[0],o.y-v.center[1])<(v.coreR??10))r.inb++;
  r.enCampo=[];for(const o of g.burrows??[]){let n=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(g.farm[(o.y+b)*W+o.x+a]>1)n++;if(n>1)r.enCampo.push(o.sp)}
  r.low=v.lowFood;r.sp={};for(const o of holes.values())r.sp[o.sp]=(r.sp[o.sp]??0)+1;
  const E=g.eth??{};r.eth=Object.fromEntries(Object.entries(E).filter(([k])=>/^tapa|cavaDeNuevo|estorb|despej/.test(k)));
  r.pop={};for(const e of w.query('Species','Health')){const k=w.get(e,'Species').id;if(['rabbit','mouse','fox','meerkat','aardvark','ratel','otter','bear'].includes(k))r.pop[k]=(r.pop[k]??0)+1}
  r.hum=[...w.query('Person','Brain')].map(e=>{const b=w.get(e,'Brain');return (b.job?.type??'-')+(b.job?.way?'!'+b.job.way:'')+(b.bother?'/'+b.bother.what[0]+(b.bother.go?'+':'-'+b.bother.why):'')+(b.hole?'/'+b.hole.k+(b.hole.go?'+':'-')+b.hole.why:'')}).join(' ');r.both=(v.bothers??[]).map(q=>q[1][0]).join('');r.holes=(v.holes??[]).map(h=>h.k+h.much).join(' ');r.house=0;
  r.trees=g.tree.reduce((a,b)=>a+(b?1:0),0);r.bushes=g.bushList.length;
  return r}},snap?0:+n);
const D=[];
for(let d=0;d<+dias;d++){await pag.evaluate(()=>{for(let i=0;i<36;i++)__sb.simulate(100)});const r=await pag.evaluate(()=>__o());D.push(r);console.log(semilla,JSON.stringify(r));
 FS.writeFileSync(sal,JSON.stringify(D));if((d+1)%4===0)FS.writeFileSync(sal+'.snap'+(d+1),await pag.evaluate(()=>__sb.snapshot()))}
console.log(semilla,'log',JSON.stringify(await pag.evaluate(()=>__sb.village.log?.filter(l=>/tap|arbust|madrig|raton/.test(l.text)))));
await nav.close();s.close();
