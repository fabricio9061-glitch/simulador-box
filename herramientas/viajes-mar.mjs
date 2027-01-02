// Los viajes a nado entre la costa nevada y la isla de hielo (v913). Pone osos polares, focas o pingüinos en playas de toda la isla, ya con ganas de viajar, y cuenta a los que
// no se alejan de la orilla de donde salen: cuántos pasos dan vueltas en el mismo lugar y cuántas veces entran y salen del agua.
//   node herramientas/viajes-mar.mjs [SEMILLA] [CUANTOS] [PASOS] [polar|seal|penguin] [main|isle]      RAIZ=otra/carpeta compara con otra versión; VER=1 muestra el recorrido del peor (PEOR=1: el que sigue); SUENO=0.05 los pone muertos de sueño
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed, N, T] = [2026, 40, 900].map((d, k) => +(process.argv[2 + k] ?? d)), K = process.argv[5] ?? 'polar', TO = process.argv[6] ?? 'main';
const M = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const d = await readFile(path.join(RAIZ, p)); r.writeHead(200, { 'content-type': M[path.extname(p)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 500, height: 400 } });
pag.on('pageerror', e => console.log('ERR', e.stack));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, seed); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 60000 });
const r = await pag.evaluate(async ({ N, T, K, TO, VS, PEOR }) => {
  const S = __sb, g = S.grid; S.clock.speed = 0; window.requestAnimationFrame = () => 0; S.simulate(3);
  const C = await import('/src/world/cold-shore.js'), rng = (await import('/src/core/rng.js')).makeRng(5), { coldShore, seaAt } = C, cold = coldShore(g); if (!cold.way) return { no: 'sin dos costas' };
  const D = cold.way[TO], beach = [];
  for (let i = 0; i < g.w * g.h; i++) { const x = i % g.w, y = (i / g.w) | 0; if (!g.inside(x, y) || !g.passable(x, y, false) || g.lakeWet[i]) continue; if ([1, -1, g.w, -g.w].some(d => D[i + d] > 12 && D[i + d] < 9999)) beach.push(i); }
  const proto = g.critters.find(c => c.k === K && !c.young && !c.gone) ?? null; if (!proto) return { no: 'no hay ' + K };
  const { being } = await import('/src/world/being.js'), mine = [];
  const make = { polar: async () => (await import('/src/world/polar-bears.js')).newPolar, seal: async () => (await import('/src/world/seals.js')).newSeal, penguin: async () => (await import('/src/world/penguins.js')).newPenguin }[K]; const fresh = await make();
  for (let k = 0; k < N; k++) { const i = beach[(rng() * beach.length) | 0], c = fresh(k % 2 ? 'M' : 'F', i % g.w + 0.2 + rng() * 0.6, ((i / g.w) | 0) + 0.2 + rng() * 0.6, rng, { born: proto.born ?? 0, vf: 0.95, vs: VS, trip: TO }); c._t = { x: c.x, y: c.y, n: 0, max: 0, flips: 0, log: [], at: [c.x.toFixed(1), c.y.toFixed(1)] }; g.critters.push(c); mine.push(c); }
  for (let t = 0; t < T; t += 3) {
    S.simulate(3);
    for (const c of mine) { const q = c._t; if (c.gone || q.end) continue; c.vf = 0.95; if (!c.trip) { q.end = S.clock.tick; q.left = D[Math.floor(c.y) * g.w + Math.floor(c.x)]; continue; }
      const sea = seaAt(g, c.x, c.y); if (q.sea != null && q.sea !== sea) q.flips++; q.sea = sea; q.d = D[Math.floor(c.y) * g.w + Math.floor(c.x)];
      if (Math.hypot(c.x - q.x, c.y - q.y) > 2) { q.x = c.x; q.y = c.y; q.n = 0; } else { q.n += 3; q.max = Math.max(q.max, q.n); }
      if (q.log.length < 400) q.log.push([S.clock.tick, c.x.toFixed(2), c.y.toFixed(2), sea ? 'agua' : 'tierra', q.d, '->' + (c.tripTo?.slice(0, 2).map(a => a.toFixed(1)).join() ?? '-'), c.s, (c.vs ?? 1).toFixed(2), c.wk ? "despierto" : ""].join(' ')); }
  }
  const A = mine.map(c => ({ gone: !!c.gone, max: c._t.max, flips: c._t.flips, d: c._t.d, trip: c.trip, end: c._t.end, left: c._t.left, at: c._t.at, log: c._t.log })).sort((a, b) => b.max - a.max);
  return { playas: beach.length, trabados: A.filter(a => a.max >= 200).length, cortan: A.filter(a => a.end && a.left > 5).length, llegan: A.filter(a => a.end && a.left <= 5).length, muertos: A.filter(a => a.gone).length, max: A.slice(0, 12).map(a => a.max), flips: A.slice(0, 12).map(a => a.flips), peor: A[PEOR] };
}, { N, T, K, TO, VS: +(process.env.SUENO ?? 0.9), PEOR: +(process.env.PEOR ?? 0) });
const { peor, ...o } = r; console.log(seed, K, TO, JSON.stringify(o)); if (process.env.VER && peor) console.log(JSON.stringify({ ...peor, log: 0 }), '\n' + peor.log.filter((_, k) => k % 4 === 0).slice(0, 70).join('\n'));
await nav.close(); srv.close();
