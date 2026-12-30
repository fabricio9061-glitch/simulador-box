// La presa que la boa ya tiene agarrada y el que lo muerden las pirañas: node herramientas/agarrados.mjs [boa|piranas|foto] [semilla] [veces | presa]
// boa: arma la escena varias veces por presa y cuenta cuántas mueren, cuántas se sueltan, qué hacen los suyos (kin) y cómo queda la boa. piranas: mete a uno en el lago con ellas
// hambrientas y cuenta los mordiscos hasta que sale. foto: capturas de la presa (rabbit, chicken, pig, boar) forcejeando, en /tmp/agarrados.
import http from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';import {mkdir,readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
async function open(seed,{root=process.env.RAIZ??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),vp={viewport:{width:1280,height:800}}}={}){
const s=http.createServer(async(q,r)=>{try{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/')p='/index.html';const d=await readFile(root+p);r.writeHead(200,{'content-type':T[path.extname(p)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(k=>s.listen(0,'127.0.0.1',k));const b=await chromium.launch(),p=await b.newPage(vp);p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);console.log('ERR',e.stack)});
await p.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},+seed);await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});await p.evaluate(()=>{__sb.clock.speed=0});
p.fin=async()=>{await b.close();s.close()};return p}

const [,,que='boa',seed='2026',cuanto]=process.argv,p=await open(seed);await mkdir('/tmp/agarrados',{recursive:true});
if(que==='piranas'){
const r=await p.evaluate(async()=>{const S=__sb,g=S.grid,w=S.world;window.requestAnimationFrame=()=>0;S.simulate(20);const sp=await import('/src/entities/spawn.js');const rng=Object.assign(()=>Math.random(),{gauss:()=>0});
 const P=()=>g.critters.filter(c=>c.k==='pfish'&&c.sp===5&&!c.gone);const out=[];const c0=P()[0];if(!c0)return 'sin pirañas';const id=g.lakeId[Math.floor(c0.y)*g.w+Math.floor(c0.x)],L=g.lakes[id];out.push(['lago',L.size,'pirañas',P().length,'e',c0.e]);
 for(const k of ['human','cow','deer','rabbit','human','cow']){for(const c of P()){c.vf=.1;c.nipAt=0;}
  let at=null,bd=1e9;for(const i of L.tiles){const x=i%g.w,y=i/g.w|0;const d=Math.hypot(x-c0.x,y-c0.y);if(d<bd){bd=d;at=[x+.5,y+.5]}}
  let e;if(k==='human'){const old=new Set(w.query('Person'));S.summon(at[0]|0,at[1]|0);e=[...w.query('Person')].find(q=>!old.has(q));if(e==null){out.push('no');continue}}else e=sp.spawnAnimal(w,rng,k,at[0]|0,at[1]|0,{ageFrac:.45});
  const q=w.get(e,'Position');q.x=at[0];q.y=at[1];const h=w.get(e,'Health');let bites=0,last=h.hp,t=0,first=null,lab=new Set(),sw=0;
  for(;t<500;t++){S.simulate(1);if(!w.has(e,'Health')||w.has(e,'Carcass')){lab.add('MURIÓ '+h.cause);break}if(last-h.hp>h.max*.03){bites++;first??=t}last=h.hp;const m=w.get(e,'Mover');if(m.swim)sw++;else if(sw){break}lab.add(w.get(e,'Brain').label)}
  out.push([k,'mordiscos',bites,'primero',first,'nadó',sw,'hp',+(h.hp/h.max).toFixed(2),[...lab].slice(0,5).join('|'),(()=>{const b=w.get(e,'Brain');return b?.retreat?'retreat':b?.job?.type})()]);w.destroy(e)}
 return out});console.log(Array.isArray(r)?r.map(x=>JSON.stringify(x)).join('\n'):r);console.log('errores',p.errs.length);await p.fin();
process.exit()}
await p.evaluate(async()=>{const S=__sb,g=S.grid,w=S.world;window.W=w;
 const sp=await import('/src/entities/spawn.js');window.SP=sp;let best,bs=1e9;for(let y=12;y<g.h-12;y+=2)for(let x=14;x<g.w-14;x+=2){let bad=0;for(let b=-7;b<=7;b++)for(let a=-9;a<=9;a++){const i=(y+b)*g.w+x+a;bad+=!g.passable(x+a,y+b)||g.lakeWet?.[i]||g.built[i]?1:g.tree[i]||g.bush?.[i]?.6:0}if(bad<bs){bs=bad;best=[x,y]}}
 window.O=best;const [bx,by]=best;for(let y=by-9;y<=by+9;y++)for(let x=bx-12;x<=bx+12;x++){const i=y*g.w+x;g.tree[i]=0;if(g.bush)g.bush[i]=0}
 window.rng=Object.assign(()=>Math.random(),{gauss:()=>0});
 window.clear=()=>{for(const e of [...w.query('Species','Position')]){const q=w.get(e,'Position');if(Math.hypot(q.x-bx,q.y-by)<26)w.destroy(e)}for(const c of g.critters)if(Math.hypot(c.x-bx,c.y-by)<26)c.gone=true;S.simulate(1)};
 window.escena=(k,o={},kin)=>{clear();const v=SP.spawnAnimal(w,rng,k,bx,by,{ageFrac:.45,...o}),b=SP.spawnAnimal(w,rng,'boa',bx+1,by,{ageFrac:.5,sex:'F'});let ks=[];if(kin){for(const [kk,oo,dx,dy] of kin){const q=SP.spawnAnimal(w,rng,kk,bx+dx,by+dy,{ageFrac:.45,...oo});ks.push(q);if(o.kid&&oo.sex==='F'){w.get(v,'Family').mother=q;}}}
  S.simulate(1);const B=w.get(b,'Brain');B.job={type:'Hunt',target:v,held:v,squeeze:true,repathAt:0,giveUpAt:S.clock.tick+600,nextBite:0};B.nextThink=S.clock.tick+400;return [v,b,ks]};
});
const shot=que==='foto'?cuanto??'rabbit':'';
if(shot){const k=shot;await p.evaluate(k=>{window.R=escena(k,{ageFrac:k==='boar'||k==='pig'?.03:.45});},k);await p.evaluate(()=>{__sb.simulate(5);const q=W.get(R[0],'Position'),st=document.querySelector('.stage'),c=__sb.cam;c.z=14;c.x=st.clientWidth/2-q.x*84;c.y=st.clientHeight/2-q.y*84});for(let i=0;i<6;i++){await p.evaluate(()=>__sb.simulate(3));await p.waitForTimeout(400);await p.screenshot({path:`/tmp/agarrados/${k}-${i}.png`,clip:{x:440,y:250,width:400,height:300}})}await p.fin();process.exit()}
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
for(const [n,k,o,kin] of [['conejo','rabbit',{}],['gallina sola','chicken',{sex:'F'}],['gallina y gallo','chicken',{sex:'F'},[['chicken',{sex:'M'},1.5,1]]],['lechón y su madre','pig',{ageFrac:.03,kid:1},[['pig',{sex:'F'},2,1]]],['jabato y su madre','boar',{ageFrac:.03,kid:1},[['boar',{sex:'F'},2,1],['boar',{sex:'F'},-2,1]]],['jabato solo','boar',{ageFrac:.03}]]){
 const r=await p.evaluate(([k,o,kin,V])=>{const out={};for(let i=0;i<V;i++){const [v,b,ks]=escena(k,o,kin);const g=__sb.grid,c0={...g.eth};let t=0,fin='',vj=new Set(),kj=new Set(),h0=W.get(b,'Health').hp;for(;t<260;t++){__sb.simulate(1);const J=W.get(v,'Brain')?.job;if(W.get(b,'Brain')?.job?.squeeze&&J)vj.add(J.type);for(const q of ks){const z=W.get(q,'Brain')?.job?.type;if(z)kj.add(z)}if(!W.has(b,'Health')||W.has(b,'Carcass')){fin='boa muerta';break}if(!W.has(v,'Health')||W.has(v,'Carcass')||W.get(v,'Health').hp<=0){fin='muere';break}if(!W.get(b,'Brain').job?.squeeze&&t>3){fin='libre';break}}
  const libre=fin==='libre'?`libre a ${t>40?'>40':'<40'}, boa ${W.get(b,'Brain').job?.type}`:fin;out[libre]=(out[libre]??0)+1;out.j=[...new Set([...(out.j??[]),...vj])];out.kin=[...new Set([...(out.kin??[]),...kj])];out.boa=[...(out.boa??[]),+(W.get(b,'Health')?.hp/h0).toFixed(2)];for(const q in g.eth)if(g.eth[q]!==(c0[q]??0)&&/boa/i.test(q))(out.eth??={})[q]=(out.eth?.[q]??0)+g.eth[q]-(c0[q]??0)}return out},[k,o,kin,+(cuanto??6)]);console.log(n,JSON.stringify(r))}
console.log('errores',p.errs.length);await p.fin();
