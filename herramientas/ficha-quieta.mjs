// La ficha quieta: abre dos de cada criatura (y gente y razas), hace pasar medio día y avisa qué cosa de la ficha se corrió de lugar,
// cambió de alto o quedó cortada. Lo único esperable es la ficha del que se murió.   node herramientas/ficha-quieta.mjs [cel | 360x640]
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'); const { chromium } = createRequire(import.meta.url)('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const srv=http.createServer(async(q,r)=>{try{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(await readFile(f))}catch{r.writeHead(404).end()}});
await new Promise(o=>srv.listen(0,'127.0.0.1',o));
const [ancho,alto]=(process.argv[2]==='cel'?'390x844':process.argv[2]??'1280x900').split('x').map(Number), nav=await chromium.launch(),p=await nav.newPage({viewport:{width:ancho,height:alto},locale:'es-UY'});
p.on('pageerror',e=>console.log('ERROR',e.stack));
await p.addInitScript(()=>{localStorage.setItem('simuladorbox.panelOpen','1');localStorage.setItem('simuladorbox.shaders','0');window.claude={hot:{data:{seed:11}}}});
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing,null,{timeout:90000});
await p.evaluate(()=>{__sb.clock.speed=0;window.requestAnimationFrame=()=>0});
const res=await p.evaluate(async()=>{
 const S=__sb,W=S.world,G=S.grid,who={},n={},put=(k,s)=>{n[k]=(n[k]??0)+1;if(n[k]<=2)who[k+'#'+n[k]]=s};
 for(const e of W.query('Species','Health'))if(!W.has(e,'Carcass'))put(W.get(e,'Species').id,{e});
 const P=[...W.query('Person','Health')];P.slice(0,8).forEach(e=>put('persona'+e,{e}));
 const q=P.length?W.get(P[0],'Position'):W.get([...W.query('Species','Health')].find(e=>W.get(e,'Species').id==='sheep'),'Position');for(let i=0;i<4;i++)S.summon(Math.floor(q.x)+i,Math.floor(q.y));['alien','orc','elf','dwarf'].forEach((r,i)=>S.summon(Math.floor(q.x)+i,Math.floor(q.y)+1,r));S.simulate(5);
 for(const e of W.query('Person','Health')){const r=W.get(e,'Person').race;if(r)put(r,{e})}
 for(const c of G.critters)if(!c.gone)put((c.young?'cria-':'')+c.k,{k:'critter',o:c});for(const c of G.bugs)if(!c.gone)put(c.k,{k:'bug',o:c});
 const R={};
 for(let t=0;t<14;t++){S.simulate(97+t*13);
  for(const[k,s]of Object.entries(who)){if(s.e!=null?!W.has(s.e,'Position'):s.o.gone)continue;
   s.e!=null?S.select(s.e):S.select(null,{k:s.k,o:s.o});S.ficha();const d=document.getElementById('panel');if(d.hidden||!d.querySelector('.cscene'))continue;
   const b=d.querySelector('.bub'),a=d.querySelector('.act'),o=d.getBoundingClientRect().top,y=x=>{const v=d.querySelector(x);return v?Math.round(v.getBoundingClientRect().top-o+d.scrollTop):-1};
   (R[k]??=[]).push({sc:d.querySelector('.cscene').offsetHeight,bub:b?b.scrollHeight:0,say:b?.textContent??'',act:a?.offsetHeight??0,at:a?.textContent??'',st:d.querySelectorAll('.st').length,j:[...d.querySelectorAll('.jar')].map(x=>x.dataset.tip).join(),jars:y('.jars'),doors:y('.cdoors'),D:[...d.querySelectorAll('.cdoors button')].map(x=>x.dataset.tab).join(),cut:[...d.querySelectorAll('.bub span,.act')].filter(x=>x.scrollHeight>x.clientHeight+1).map(x=>x.className+x.textContent).join('|'),say0:!!b,top:y('.states'),pl:d.querySelector('.plate').offsetHeight,sub:d.querySelector('.psub')?.textContent})}
 }return R});
const all=Object.values(res).flat(),h=f=>{const m={};for(const x of all)m[f(x)]=(m[f(x)]??0)+1;return JSON.stringify(m)};
console.log('escena',h(x=>x.sc));console.log('globo',h(x=>x.bub));console.log('act',h(x=>x.act));console.log('estados',h(x=>x.st));console.log('placa',h(x=>x.pl));
let m=0;for(const[k,L]of Object.entries(res))for(const f of['j','jars','D','doors','sc','pl','say0']){const s=[...new Set(L.map(x=>x[f]))];if(s.length>1){m++;if(m<70||f==='j')console.log('SE MUEVE',k,f,s.join(' / '))}}
console.log('fichas',Object.keys(res).length,'movidas',m);console.log('CORTADOS',JSON.stringify([...new Set(all.map(x=>x.cut).filter(Boolean))].slice(0,12)));const pp=new Set;for(const[k,L]of Object.entries(res)){const s=[...new Set(L.map(x=>x.sub))];if(new Set(L.map(x=>x.pl)).size>1)console.log('PLACA',k,s.join(' ## '))};await nav.close();srv.close();
