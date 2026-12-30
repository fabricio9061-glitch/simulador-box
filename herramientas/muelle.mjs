// Muelle repleto: los barcos de un mismo puerto salen y vuelven sin parar unos 33 días, y cuenta cuántas veces se enciman: node herramientas/muelle.mjs [semilla]
// Imprime los primeros casos con lo que hacía cada uno antes. Es mucho más tránsito que en una partida: lo normal ahí son unos 25 roces breves (eran más de 100).
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [semilla = '2026', dias = '3', carpeta = '/tmp/dias-mar'] = process.argv.slice(2), RAIZ = process.cwd(); fs.mkdirSync(carpeta, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'text/plain' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 760 }, locale: 'es' }), malo = []; pag.on('pageerror', e => malo.push(String(e.stack ?? e).slice(0, 600)));
await pag.addInitScript(seed => { performance.setResourceTimingBufferSize(3000); window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log('pueblos', JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, g = S.grid, I = await import(performance.getEntriesByType('resource').map(r => r.name).find(r => r.includes('/world/ice-isle.js'))); S.clock.speed = 0; window.__towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean);
  const coast = (x, y) => { for (let r = 6; r < 16; r += 2) for (let k = 0; k < 12; k++) { const X = Math.round(x + Math.cos(k * 0.52) * r), Y = Math.round(y + Math.sin(k * 0.52) * r); if (g.inside(X, Y) && g.lakes[g.lakeId[Y * g.w + X]]?.sea) return true; } return false; };
  const C = []; for (let y = 10; y < g.h - 10; y += 3) for (let x = 10; x < g.w - 10; x += 3) { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (g.passable(x + a, y + b)) n++; if (n > 74 && coast(x, y) && !I.isleAt(g, x, y)) C.push([x, y]); }
  const at = []; for (const r of [null, 'orc', 'dwarf']) { let best = null, bd = -1; for (const c of C) { const d = at.length ? Math.min(...at.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) : 1; if (d > bd) { bd = d; best = c; } } if (!best) break; at.push(best); for (let i = 0; i < 9; i++) S.summon(best[0] + i % 3, best[1] + (i / 3 | 0), r ?? undefined); } S.simulate(200); return at;
})));
for (const f of ['pueblo-de-hielo.js', 'puerto.js']) console.log(f, JSON.stringify(await pag.evaluate(fs.readFileSync(path.join(RAIZ, 'herramientas/comercio', f), 'utf8'))));
await pag.evaluate(async () => {                                              // y dos de pesca en el mismo muelle
  const F = await import(performance.getEntriesByType('resource').map(r => r.name).find(r => r.includes('/world/fishing.js'))), v = __towns().find(t => t.port != null); if (v) for (const k of ['raft', 'boat']) F.makeBoat(__sb.world, __sb.grid, v.port, k);
  const w = __sb.world; window.V = { enc: [], quieto: [], huerf: [], visto: {}, pos: new Map() };
  window.mira = n => { for (let i = 0; i < n; i += 10) { __sb.simulate(10); const t = __sb.clock.tick, B = [...w.query('Boat', 'Position')].map(b => [b, w.get(b, 'Boat'), w.get(b, 'Position')]);
    for (let a = 0; a < B.length; a++) for (let c = a + 1; c < B.length; c++) if (Math.abs(B[a][2].x - B[c][2].x) < (B[a][1].kind === 'cargo' || B[c][1].kind === 'cargo' ? 2.2 : 1.4) && Math.abs(B[a][2].y - B[c][2].y) < 0.5) V.enc.push([t, B[a][0], B[a][1].kind, B[c][0], B[c][1].kind, B[a][2].x | 0, B[a][2].y | 0]);
    for (const [b, o, p] of B) { const q = V.pos.get(b), k = `${p.x.toFixed(2)},${p.y.toFixed(2)}`; if (!q || q.k !== k || !o.path.length) V.pos.set(b, { k, t }); else if (t - q.t === 400) V.quieto.push([t, b, o.kind, k, o.path.length]); if (o.moving || o.path.length) V.visto[`${o.war ? 'guerra ' : ''}${o.kind}`] = (V.visto[`${o.war ? 'guerra ' : ''}${o.kind}`] ?? 0) + 1; }
    for (const e of w.query('Person', 'Brain')) { const c = w.get(e, 'Brain').canoe; if (c != null && !w.has(c, 'Boat')) V.huerf.push([t, e, c, w.get(e, 'Brain').label]); } } };
});

console.log(await pag.evaluate(async () => {
  const F = await import(performance.getEntriesByType('resource').map(r => r.name).find(r => r.includes('/world/fishing.js'))), w=__sb.world,g=__sb.grid; let sd=5; const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const v=__towns().find(t=>t.port!=null), all=[...w.query('Boat','Position')], B=all.filter(b=>w.get(b,'Boat').dock===v.port); for(const b of all) if(!B.includes(b)) w.get(b,'Boat').path=[];
  const out=[B.map(b=>w.get(b,'Boat').kind+w.get(b,'Boat').home).join(' ')]; let bad=0, ev=0, shown=0, max=0, st=0;
  const O=new Map(B.map(b=>[b,{s:'home',t:0}])); let hist=[], on=null;
  for(let t=0;t<120000;t++){
    for(const b of B){const o=w.get(b,'Boat'),p=w.get(b,'Position'),q=O.get(b); if(o.path.length){q.mv=t;continue} if(t<q.t) continue;
      if(q.s==='home'){ const a=R()*6.283,r=10+R()*12,x=Math.round(p.x+Math.cos(a)*r),y=Math.round(p.y+Math.sin(a)*r); if(!g.inside(x,y)) continue; const P=F.seaRoute(g,[p.x|0,p.y|0],[x,y],o.kind); if(P&&P.length<60){o.path=P.map(z=>[...z]);q.s='out';q.t=t+50} }
      else { const P=F.seaRoute(g,[p.x|0,p.y|0],o.home,o.kind); if(P){o.path=P.map(z=>[...z]);} q.s='home'; q.t=t+200+R()*1200|0; } }
    F.boatSystem(w,g); 
    for(const b of B){const o=w.get(b,'Boat');max=Math.max(max,o.dodged|0)}
    let hit=null; for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=w.get(B[i],'Position'),c=w.get(B[j],'Position'),k=[B[i],B[j]].some(b=>w.get(b,'Boat').kind==='cargo')?2.2:1.4; if(Math.abs(a.x-c.x)<k-0.01&&Math.abs(a.y-c.y)<0.5) hit=[i,j]}
    hist.push(B.map(b=>{const o=w.get(b,'Boat'),p=w.get(b,'Position');return `${o.kind} ${p.x.toFixed(2)},${p.y.toFixed(2)} d${o.dodged|0} s${o.side} n${o.path.length} ${o.path[0]??''}`}).join(' | ')); if(hist.length>400) hist.shift();
    if(hit){bad++; if(on===null){on=t;ev++; if(shown++<5) out.push('--- t'+t+' '+hit, ...[300,200,100,40,10,1,0].map(k=>hist[hist.length-1-k]).filter(Boolean))}} else if(on!==null){out.push('fin tras '+(t-on));on=null}
  }
  return out.slice(0,90).join('\n')+`\npasos encimados ${bad} veces ${ev} dodged max ${max}`;
}));
await nav.close(); srv.close(); process.exit(0);
