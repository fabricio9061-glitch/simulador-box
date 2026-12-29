// Abre una partida guardada por medir-estorbos.mjs, pone una mata y madrigueras en medio del campo (como si ya las hubieran visto un día entero) y sigue qué hacen: node herramientas/armar-estorbos.mjs REPO SEMILLA partida.snap4 HORAS salida
import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import FS from 'node:fs';import {createRequire} from 'node:module';
const [RAIZ,semilla,snap,horas,sal]=process.argv.slice(2);
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:1100,height:760},deviceScaleFactor:2,locale:'es-UY'});pag.on('pageerror',e=>console.log('ERR',e.stack));
await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+semilla);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});

const txt=FS.readFileSync(snap,'utf8');
await pag.evaluate(t=>__sb.load(t),txt);
const W=await pag.evaluate(async()=>{const S=__sb;S.clock.speed=0;const g=S.grid,W=g.w;let out=[];
 const v=S.village,id=v.id??0;for(const i of g.farmList)if(g.farm[i]===1&&!g.tree[i]&&!g.bush[i])g.farm[i]=2;   // lo marcado, ya arado: así hay medio del campo
 const F=g.farmList.filter(i=>g.farm[i]>1),D8=[1,-1,W,-W,W+1,W-1,-W+1,-W-1];
 const full=F.map(i=>[i,D8.filter(d=>g.farm[i+d]>1).length]).filter(q=>q[1]>=6).sort((a,b)=>b[1]-a[1]).map(q=>q[0]);
 const far=(i,l)=>l.every(j=>Math.hypot(i%W-j%W,(i/W|0)-(j/W|0))>=2.2);const pick=[];for(const i of full)if(far(i,pick))pick.push(i);
 const wipe=i=>{g.farm[i]=0;g.growth[i]=0;const k=g.farmList.indexOf(i);if(k>=0)g.farmList.splice(k,1)};
 if(pick[0]!=null){wipe(pick[0]);g.bush[pick[0]]=1;g.berries[pick[0]]=2;g.bushList.push(pick[0]);out.push(['bush',pick[0]%W,pick[0]/W|0])}
 const h=(sp,i)=>{wipe(i);const o=g.burrows.filter(o=>o.sp===sp&&(o.prog??1)>=1)[0];if(!o)return;o.x=i%W;o.y=i/W|0;o.nag={v:id,n:1.3,way:'field'};(o.seen??={})[id]=S.clock.tick;out.push([sp,o.x,o.y,o.id])};
 if(pick[1]!=null)h('rabbit',pick[1]);if(pick[2]!=null)h('mouse',pick[2]);if(pick[3]!=null)h('aardvark',pick[3]);
 const st=S.world.get(v.storage,'Inventory');if(st)for(const k of ['berries','fish','wheat'])st.items?st.items[k]=(st.items[k]??0)+120:st[k]=(st[k]??0)+120;   // comida de sobra: con hambre, todos salen a juntar y nadie despeja
 g.treeVersion++;window.__w=out;return [out,F.length,full.length]});
console.log(JSON.stringify(W));
const shot=async(n,at)=>{await pag.evaluate(at=>{const c=__sb.cam,q=document.querySelector('.stage'),o=at??[__w[0][1],__w[0][2]];c.z=5;c.x=q.clientWidth/2-(o[0]+.5)*30;c.y=q.clientHeight/2-(o[1]+.5)*30},at??null);await pag.waitForTimeout(700);await pag.screenshot({path:sal+n+'.png'})};
const vistos=new Set();   // una captura la primera vez que alguien saca cada cosa
await shot('-0');
for(let k=0;k<+horas/2;k++){for(let i=0;i<20;i++){const q=await pag.evaluate(()=>{const S=__sb,w=S.world,W=S.grid.w;S.simulate(15);return [...w.query('Person','Brain')].map(e=>{const j=w.get(e,'Brain').job,p=w.get(e,'Position');return !j?.type?null:j.type==='Uproot'&&j.way?['Uproot-'+j.what+'-'+j.phase,j.tile%W,j.tile/W|0,p.x,p.y]:j.type==='FillDen'?['FillDen-'+j.P?.k+'-'+j.phase,p.x|0,p.y|0,p.x,p.y]:null}).filter(q=>q&&Math.hypot(q[1]-q[3],q[2]-q[4])<2.5)});for(const c of q)if(!vistos.has(c[0])){vistos.add(c[0]);console.log('VISTO',c[0]);await shot('-'+c[0],[c[1],c[2]])}}
 const r=await pag.evaluate(()=>{const S=__sb;const g=S.grid,W=g.w,w=S.world,v=S.village;
 const hum=[...w.query('Person','Brain')].map(e=>{const b=w.get(e,'Brain');return (b.why??[]).map(q=>q.join('')).join(',')+'|'+(b.job?.type??'-')+(b.job?.way?'!'+b.job.way:'')+(b.bother?'/'+b.bother.what[0]+(b.bother.go?'+':'-'+b.bother.why):'')+(b.hole?'/'+b.hole.k+(b.hole.go?'+':'-')+b.hole.why:'')});
 const enCampo=g.burrows.filter(o=>{let n=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(g.farm[(o.y+b)*W+o.x+a]>1)n++;return n>1}).map(o=>o.sp+(o.nag?.n?.toFixed(1)??'')).join(' ');
 return {enCampo,t:+(S.clock.tick/3600).toFixed(2),o:__w.map(q=>q[0]==='bush'?['bush',g.bush[q[2]*W+q[1]],g.farm[q[2]*W+q[1]]]:[q[0],!!g.burrows.find(o=>o.id===q[3]),g.farm[q[2]*W+q[1]],g.burrows.find(o=>o.id===q[3])?.nag?.n?.toFixed(2)]),low:v.lowFood,hold:(v.holeAt??0)>S.clock.tick,both:v.bothers?.length,holes:v.holes?.map(h=>h.k+h.much),hum:hum.join('  '),eth:Object.fromEntries(Object.entries(g.eth??{}).filter(([k])=>/^tapa|cavaDe|desp|reabre/.test(k)))}});
 console.log(JSON.stringify(r));}
console.log(JSON.stringify(await pag.evaluate(()=>__sb.village.log?.slice(-12))));
await shot('-fin');await nav.close();s.close();
