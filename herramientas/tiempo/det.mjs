// node det.mjs CARPETA SEMILLA PASOS cada [partida]
import http from 'node:http';import path from 'node:path';import fs from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
const [RAIZ,seed,pasos,cada,part='-']=process.argv.slice(2);const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{const d=fs.readFileSync(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:900,height:600}});const errs=[];pag.on('pageerror',e=>errs.push(String(e.stack).slice(0,300)));
await pag.addInitScript(([seed])=>{const mk=s=>{let a=(s*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};window.reseed=n=>{Math.random=mk(n)};reseed(seed);
 const raf=window.requestAnimationFrame;window.__stop=false;window.requestAnimationFrame=f=>raf.call(window,t=>{if(!window.__stop)f(t);});window.claude={hot:{data:{seed,size:1}}};
 let S;Object.defineProperty(window,'__sb',{get:()=>S,set:v=>{S=v;window.__stop=true},configurable:true});},[+seed]);
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
await pag.evaluate(()=>{window.__stop=true;__sb.clock.speed=0});await new Promise(o=>setTimeout(o,500));
if(part!=='-')await pag.evaluate(t=>{__sb.load(t);__sb.clock.speed=0},fs.readFileSync(part,'utf8'));
await pag.evaluate(()=>reseed(99));const H=[];
const snap=async()=>{const t=await pag.evaluate(()=>{const o=JSON.parse(__sb.snapshot());delete o.savedAt;return JSON.stringify(o)});H.push(createHash('md5').update(t).digest('hex').slice(0,8))};
await snap();for(let i=0;i<+pasos;i+=+cada){await pag.evaluate(n=>__sb.simulate(n),+cada);await snap()}
console.log(RAIZ,seed,H.join(' '),errs.slice(0,2));await nav.close();s.close();
