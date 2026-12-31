// La serpiente que duerme al aire libre y siente pasar a uno enorme: node herramientas/serpiente-tiembla.mjs [semilla] [veces]. Hace pasar un elefante, una vaca y un conejo a
// distintas distancias de cada una y cuenta cuántas se despiertan, y de esas cuántas se van.
import http from 'node:http';import path from 'node:path';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
async function abrir(RAIZ,seed,vp={width:1100,height:800}){const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const T={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png'};
const s=http.createServer(async(q,r)=>{const f=path.join(RAIZ,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));try{let d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]??'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}});
await new Promise(o=>s.listen(0,'127.0.0.1',o));const nav=await chromium.launch(),p=await nav.newPage({viewport:vp,locale:'es-UY'});const malo=[];p.on('pageerror',x=>{malo.push(x.stack);console.log(x.stack)});
await p.addInitScript(d=>{window.claude={hot:{data:d}}},{seed:+seed,size:1,fauna:1});await p.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`);await p.waitForFunction(()=>window.__sb?.playing&&__sb.grid?.critters,null,{timeout:120000});
await p.evaluate(()=>{__sb.clock.speed=0;
 const urls=performance.getEntriesByType('resource').map(r=>r.name);window.mod=n=>import(urls.find(u=>u.includes('/src/'+n+'.js'))??('/src/'+n+'.js'));});
return{p,malo,fin:async()=>{await nav.close();s.close()}}}
const [semilla = '2026', veces = '60'] = process.argv.slice(2), { p, malo, fin } = await abrir('.', +semilla);
console.log(await p.evaluate(async N => {
  const S = __sb, w = S.world, g = S.grid, { treadTick } = await mod('ai/trodden'), { isSnake } = await mod('data/snake-kinds'), out = [], all = [...w.query('Species', 'Position', 'Brain', 'Mover', 'Health')].filter(e => !w.has(e, 'Carcass')), id = e => w.get(e, 'Species').id;
  const sn = all.filter(e => isSnake(id(e))); let T = S.clock.tick; for (const e of all) w.get(e, 'Mover').path = [];
  for (const k of ['elephant', 'cow', 'rabbit']) for (const d of [1.2, 3, 5]) {
    const o = all.find(e => id(e) === k); if (o == null) continue; let up = 0, go = 0, n = 0; const q = w.get(o, 'Position'), keep = [q.x, q.y]; w.get(o, 'Mover').path = [[0, 0]];
    for (let i = 0; i < N; i++) for (const s of sn) {
      const b = w.get(s, 'Brain'), p = w.get(s, 'Position'); T += 3000; T -= T % 3; b.asleep = true; b.inDen = b.buried = false; b.perched = null; b.mad = null; b.retreat = null; q.x = p.x + d; q.y = p.y;
      treadTick(w, g, Math.random, T); n++; if (!b.asleep) { up++; if (b.retreat) go++; }
    }
    [q.x, q.y] = keep; w.get(o, 'Mover').path = []; out.push(`${k} a ${d} casillas: se despiertan ${Math.round(up / n * 100)} de 100, se van ${Math.round(go / n * 100)}`);
  }
  return `${sn.length} serpientes\n` + out.join('\n');
}, +veces)); console.log('errores', malo.length); await fin(); process.exit(malo.length ? 1 : 0);
