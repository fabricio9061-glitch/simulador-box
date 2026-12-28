import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
export const RAIZ=path.resolve(import.meta.dirname,'../..');
const {chromium}=createRequire(process.env.PLAYWRIGHT??import.meta.url)('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
export async function open(seed,{w=1200,h=800,freeze=true,raiz=RAIZ,dsf=1,locale='en-US'}={}){
 const s=http.createServer(async(q,r)=>{const f=path.join(raiz,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
 await new Promise(o=>s.listen(0,'127.0.0.1',o));
 const nav=await chromium.launch(),pag=await nav.newPage({viewport:{width:w,height:h},deviceScaleFactor:dsf,locale});const errs=[];pag.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600)));pag.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text().slice(0,400))});
 await pag.addInitScript(seed=>{window.claude={hot:{data:{seed}}}},seed);
 await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await pag.waitForFunction(()=>window.__sb?.playing,null,{timeout:120000});
 await pag.evaluate(f=>{__sb.clock.speed=0;

},freeze);
 return {pag,errs,close:async()=>{await nav.close();s.close()}};
}
