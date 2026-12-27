// abre partidas viejas y mira edad/vida por especie antes y después
import http from 'node:http';import path from 'node:path';import fs from 'node:fs';import {createRequire} from 'node:module';
const [RAIZ,dias,...saves]=process.argv.slice(2);const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{const d=fs.readFileSync(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});await new Promise(o=>s.listen(0,'127.0.0.1',o));
const nav=await chromium.launch();
for(const sv of saves){const pag=await nav.newPage();const er=[];pag.on('pageerror',e=>er.push(String(e.stack).slice(0,300)));
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:180000});await pag.evaluate(()=>{__sb.clock.speed=0;window.requestAnimationFrame=()=>0;});
const txt=fs.readFileSync(sv,'utf8'),old=JSON.parse(txt),A={};for(const c of old.critters.list)if(c.agemax){const a=A[c.k]??={n:0,r:0};a.n++;a.r+=c.age/c.agemax}
const look=()=>pag.evaluate(()=>{const A={};let p=0;for(const c of __sb.grid.critters)if(!c.gone&&c.agemax){const a=A[c.k]??={n:0,r:0,by:0};a.n++;a.r+=c.age/c.agemax;a.by+=c.bredYear??0}for(const e of __sb.world.query('Person','Health'))p++;return{A,p,old:JSON.stringify(__sb.stats.deaths),clock:document.querySelector('#clockTxt').textContent}});
await pag.evaluate(t=>{__sb.load(t);__sb.clock.speed=0},txt);await pag.evaluate(()=>__sb.simulate(3));const b=await look();
for(let i=0;i<+dias*12;i++)await pag.evaluate(()=>__sb.simulate(300));const c=await look();
console.log(sv,'personas',b.p,c.p,b.clock,c.clock,er);console.log(b.old);console.log(c.old);
for(const k of new Set([...Object.keys(A),...Object.keys(c.A)]))console.log(k.padEnd(10),A[k]?.n??0,(A[k]?A[k].r/A[k].n:0).toFixed(2),'|',b.A[k]?.n??0,(b.A[k]?b.A[k].r/b.A[k].n:0).toFixed(2),'|',c.A[k]?.n??0);
// ida y vuelta
const t2=await pag.evaluate(()=>__sb.snapshot()),j2=typeof t2==='string'?JSON.parse(t2):t2;console.log('yearDays',j2.yearDays);await pag.close()}
await nav.close();s.close();
