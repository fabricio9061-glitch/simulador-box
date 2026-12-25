import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ=new URL('../../', import.meta.url).pathname.slice(0, -1), T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
export async function open(seed, dpr=2){
  const sv=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{const d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d);}catch{r.writeHead(404).end();}});
  await new Promise(o=>sv.listen(0,'127.0.0.1',o));
  const nav=await chromium.launch(), errs=[], pg=await nav.newPage({viewport:{width:900,height:600},deviceScaleFactor:dpr});
  pg.on('pageerror',e=>errs.push(String(e)+' '+(e.stack||''))); pg.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.location().url))errs.push(m.text()+' '+m.location().url);});
  await pg.addInitScript(s=>{localStorage.setItem('simuladorbox.shaders','0');window.claude={hot:{data:{seed:s}}};},seed);
  await pg.goto('http://127.0.0.1:'+sv.address().port+'/?jugar&sprites=2d');
  try{await pg.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});}catch(e){console.log('NO CARGA',errs);await nav.close();sv.close();process.exit(1);}
  await pg.evaluate(()=>{__sb.clock.speed=0;});
  const place=()=>pg.evaluate(()=>{const m=__sb.map,W=m.W,H=m.H;let b=null,d0=1e9;for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){if(m.bio[y*W+x]!==5)continue;let ok=1;for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++){const i=(y+c)*W+x+a;if(m.bio[i]!==5||!__sb.grid.passable(x+a,y+c)||__sb.grid.tree?.[i])ok=0;}const d=Math.hypot(x-W/2,y-H/2);if(ok&&d<d0){d0=d;b=[x,y];}}return b;});
  const look=(x,y,z)=>pg.evaluate(([x,y,z])=>{const s=document.querySelector('.stage'),c=__sb.cam;c.z=z;c.x=s.clientWidth/2-x*6*z;c.y=s.clientHeight/2-y*6*z;},[x,y,z]);
  const close=async()=>{await nav.close();sv.close();if(errs.length)console.log('ERRORES',errs.length,[...new Set(errs)].slice(0,6).join('\n'));else console.log('sin errores');};
  return {pg,place,look,close,errs};
}
