// Abre una partida guardada por medir-estorbos.mjs, pone una mata y madrigueras en medio del campo y sigue qué hacen: node herramientas/armar-estorbos.mjs REPO SEMILLA partida.snap4 HORAS salida
import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import FS from 'node:fs';import {createRequire} from 'node:module';
const [RAIZ,semilla,snap,horas,sal]=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:1100,height:760},deviceScaleFactor:2});pag.on('pageerror',e=>console.log('ERR',e.stack));
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});

const txt=FS.readFileSync(snap,'utf8');
await pag.evaluate(t=>__sb.load(t),txt);
const W=await pag.evaluate(async()=>{const S=__sb;S.clock.speed=0;const g=S.grid,W=g.w;let out=[];
 const v=S.village,id=v.id??0,F=g.farmList.filter(i=>g.farm[i]>1);
 const full=F.filter(i=>[1,-1,W,-W,W+1,W-1,-W+1,-W-1].every(d=>g.farm[i+d]>0));
 const far=(i,l)=>l.every(j=>Math.hypot(i%W-j%W,(i/W|0)-(j/W|0))>=3);const pick=[];for(const i of full)if(far(i,pick))pick.push(i);
 const wipe=i=>{g.farm[i]=0;g.growth[i]=0;const k=g.farmList.indexOf(i);if(k>=0)g.farmList.splice(k,1)};
 if(pick[0]!=null){wipe(pick[0]);g.bush[pick[0]]=1;g.berries[pick[0]]=2;g.bushList.push(pick[0]);out.push(['bush',pick[0]%W,pick[0]/W|0])}
 const h=(sp,i)=>{wipe(i);const o=g.burrows.filter(o=>o.sp===sp&&(o.prog??1)>=1)[0];if(!o)return;o.x=i%W;o.y=i/W|0;out.push([sp,o.x,o.y,o.id])};
 if(pick[1]!=null)h('rabbit',pick[1]);if(pick[2]!=null)h('mouse',pick[2]);if(pick[3]!=null)h('aardvark',pick[3]);
 g.treeVersion++;window.__w=out;return [out,F.length,full.length]});
console.log(JSON.stringify(W));
const shot=async n=>{await pag.evaluate(()=>{const S=__sb,o=__w[1]??__w[0];S.cam.zoom=3;S.cam.x=(o[1]+.5)*16-1100/6;S.cam.y=(o[2]+.5)*16-760/6});await pag.waitForTimeout(500);await pag.screenshot({path:sal+n+'.png'})};
await shot('-0');
for(let k=0;k<+horas/2;k++){const r=await pag.evaluate(()=>{const S=__sb;for(let i=0;i<3;i++)S.simulate(100);const g=S.grid,W=g.w,w=S.world,v=S.village;
 const hum=[...w.query('Person','Brain')].map(e=>{const b=w.get(e,'Brain');return (b.job?.type??'-')+(b.job?.way?'!'+b.job.way:'')+(b.bother?'/'+b.bother.what[0]+(b.bother.go?'+':'-'+b.bother.why):'')+(b.hole?'/'+b.hole.k+(b.hole.go?'+':'-')+b.hole.why:'')});
 return {t:+(S.clock.tick/3600).toFixed(2),o:__w.map(q=>q[0]==='bush'?['bush',g.bush[q[2]*W+q[1]],g.farm[q[2]*W+q[1]]]:[q[0],!!g.burrows.find(o=>o.id===q[3]),g.farm[q[2]*W+q[1]],g.burrows.find(o=>o.id===q[3])?.nag?.n?.toFixed(2)]),both:v.bothers?.length,holes:v.holes?.map(h=>h.k+h.much),hum:hum.join(' '),eth:Object.fromEntries(Object.entries(g.eth??{}).filter(([k])=>/^tapa|cavaDe|desp|reabre/.test(k)))}});
 console.log(JSON.stringify(r));if(k%8===7)await shot('-'+(k+1))}
console.log(JSON.stringify(await pag.evaluate(()=>__sb.village.log?.slice(-12))));
await nav.close();s.close();
