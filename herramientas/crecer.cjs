// Hace crecer una isla nueva unos días y guarda la partida al final de cada uno, para medir en un mundo de verdad y no en uno recién creado.
//   NODE_PATH=$(npm root -g) node herramientas/crecer.cjs . 11 6 12 /tmp/p11.json      (semilla, días, aldeanos, salida: /tmp/p11-d1.json ... -d6.json)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [,,RAIZ,SEED,DIAS,VIL,OUT]=process.argv;const T={'.html':'text/html','.js':'text/javascript'};
const s=http.createServer((q,r)=>{const p=new URL(q.url,'http://x').pathname;fs.readFile(path.join(RAIZ,p==='/'?'/index.html':p),(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':T[path.extname(p==='/'?'x.html':p)]||'application/octet-stream'}).end(d)})});
s.listen(0,async()=>{const b=await chromium.launch(),g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));
await g.addInitScript(sd=>{window.claude={hot:{data:{seed:+sd}}};localStorage.setItem('simuladorbox.shaders','0')},SEED);
await g.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await g.waitForFunction(()=>window.__sb?.playing,null,{timeout:60000});
await g.evaluate(v=>{window.requestAnimationFrame=()=>0;const c=__sb.grid;let n=0;for(let r=0;n<v&&r<4000;r++){const x=60+Math.floor(Math.random()*90),y=30+Math.floor(Math.random()*60);if(c.passable(x,y,false)){try{__sb.summon(x,y);n++}catch{}}}},+VIL);
for(let d=0;d<DIAS*4;d++){const r=await g.evaluate(()=>{const a=performance.now();__sb.simulate(900);const w=__sb.world,c=__sb.grid.critters;return [((performance.now()-a)/900).toFixed(2),__sb.grid.w+'x'+__sb.grid.h,c&&c.list?c.list.length:Object.keys(c||{}).length]});console.log((d+1)/4,r.join(' '));if((d+1)%4==0)fs.writeFileSync(OUT.replace('.json','-d'+(d+1)/4+'.json'),await g.evaluate(()=>__sb.snapshot()))}
await b.close();s.close()});
