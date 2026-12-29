// Quién pisa qué: mira a todos los que andan por el suelo cada 5 pasos y cuenta, por clase de objeto, cuántas veces tienen los pies adentro.
// Los objetos se arman acá aparte, igual para una versión vieja que para una nueva. move: caminando; quieto: parado o trabajando ahí.
(async()=>{const v=document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0]??'';const im=async p=>import(p);
const {touching,walker,FEET}=await im('/src/world/solid.js'),{halfLong}=await im('/src/world/bodies-apart.js'),{hash}=await im('/src/core/rng.js'),T=await im('/src/world/trees.js'),{bedsOf}=await im('/src/world/beds.js'),{burntStage}=await im('/src/world/cactus-fire.js'+v).catch(()=>im('/src/world/cactus-fire.js'));
const {grid:g,world:w}=__sb,out={},who={};let n=0;const add=(k,m,s)=>{const q=k+(m?' andando':' quieto');out[q]=(out[q]??0)+1;const z=q+': '+s;who[z]=(who[z]??0)+1};
const till=(x,y)=>g.inside(x,y)&&g.farm[y*g.w+x]>=2;
for(let r=0;r<N;r++){const X=[],now=g.tickNow;const box=(k,a,b,c,d)=>X.push([k,(a+c)/2,(b+d)/2,(c-a)/2,(d-b)/2,1]),ell=(k,x,y,a,b,s)=>X.push([k,x,y,a,b,0,s]);
for(const e of w.query('Structure','Position')){const s=w.get(e,'Structure'),p=w.get(e,'Position');if(s.merchantUntil>now){const a=p.x+(s.hall?44:s.kind==='camp'?30:34)/16,b=p.y+(s.hall?1.2:.9);box('carreta',a+.3,b-.5,a+2.3,b-.08)}
const I=w.get(e,'Inventory')?.items;if(I&&((s.kind==='camp'&&!s.hall)||s.kind==='storage')&&(I.pot||I.rawpot||I.brick)){const W=Math.min(26,(I.brick?10:0)+Math.min(4,I.pot??0)*6.5+Math.min(3,I.rawpot??0)*6)/16,a=p.x+(s.kind==='camp'?.25:-1.56);box('vasijas',a,p.y+.82,a+W,p.y+1.1)}}
for(const b of bedsOf(g,now))if(b.kind==='ape'||b.kind==='sow')ell('nido',b.x,b.y,.55,.22,b.kind==='ape'?['gorilla']:b.kind==='sow'?['boar','pig']:['boar','pig']);
for(const e of w.query('Egg','Position')){const p=w.get(e,'Position');ell('huevos',p.x,p.y-.04,.2,.09,[w.get(e,'Egg').species])}
for(const e of w.query('Carcass','Position','Species')){const p=w.get(e,'Position'),a=halfLong(w,e);if(a>=.25)ell('cuerpo muerto',p.x,p.y+FEET,a*.85,.07+a*.2)}
for(let i=0;i<g.farm.length;i++){const x=i%g.w,y=i/g.w|0;if(g.farm[i]>=3&&hash(x,y,71)<.05&&till(x-1,y)&&till(x+1,y)&&till(x,y-1)&&till(x,y+1))ell('espantapájaros',x+.5,y+.7,.12,.07);
if(g.snag?.[i]&&g.treeCutUntil[i]>now&&burntStage(g,i,g.treeCutUntil[i]-now)==='down'){const q=Math.floor(hash(x,y,61)*5);if(q<3)ell('tronco caído',x+.5,y+.65+hash(x,y,63)*.3,q?.45:.7,.12)}}
const see=(x,y,m,id,job)=>{n++;const s=touching(g,w,x,y,0);if(s&&!['nest','log','pole','cart','pots'].includes(s.k))add(s.k,m,id+' '+job);if(g.built[Math.floor(y)*g.w+Math.floor(x)]&&[1,2,11].includes(g.built[Math.floor(y)*g.w+Math.floor(x)])&&y%1>.45&&y%1<.8)add('muro o cerca',m,id+' '+job);
for(const [k,a,b,rx,ry,q,s] of X)if(!s?.includes(id)&&(q?Math.abs(x-a)<rx&&Math.abs(y-b)<ry:((x-a)/rx)**2+((y-b)/ry)**2<1))add(k,m,id+' '+job)};
for(const e of w.query('Mover','Position','Species','Health')){const b=w.get(e,'Brain'),m=w.get(e,'Mover');if(w.has(e,'Carcass')||b?.inDen||b?.inside||b?.job?.leap||m.aloft||m.swim||m.out)continue;const p=w.get(e,'Position');see(p.x,p.y+FEET,m.path.length>0,w.get(e,'Species').id,b?.job?.type??'')}
for(const c of g.critters)if(walker(c))see(c.x,c.y,Math.hypot(c.x-(c._px??c.x),c.y-(c._py??c.y))>.003,c.k,c.s),c._px=c.x,c._py=c.y;
__sb.simulate(5)}
const top=(o,k)=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,k));return {n,o:top(out,40),q:top(who,45)}})()
