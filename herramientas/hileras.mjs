// Casas en hilera: un pueblo elige dónde van N casas y se levantan en el momento. Mira cuántas quedan pegadas, que nada se encime, que a cada puerta
// se llegue caminando y cuántas casas se lleva un incendio que nadie apaga.
//   node herramientas/hileras.mjs SEMILLA carpeta [casas=10] [incendios=200]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '11', sale = '/tmp/hileras', casas = '10', fuegos = '200'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), errs = [];
pag.on('pageerror', e => errs.push(String(e.stack ?? e).slice(0, 400)));
await pag.addInitScript(d => { window.claude = { hot: { data: d } }; }, { seed: +semilla });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const r = await pag.evaluate(async ([N, F]) => {
  const V = (document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/) ?? [''])[0], m = f => import(`/src/${f}.js${V}`), [H, B, R, P, FI] = await Promise.all(['world/housing', 'world/build', 'world/raise-works', 'ai/pathfinding', 'world/fire'].map(m));
  const S = __sb, g = S.grid, w = S.world, W = g.w, b = S.map.bio; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  let best = null; for (let y = 12; y < g.h - 12; y += 2) for (let x = 12; x < W - 12; x += 2) { let n = 0; for (let j = -10; j <= 10; j++) for (let i = -12; i <= 12; i++) { const k = (y + j) * W + x + i; if (g.inside(x + i, y + j) && g.passable(x + i, y + j) && [3, 4, 5, 6].includes(b[k])) n++; } if (!best || n > best[0]) best = [n, x, y]; }
  for (let k = 0; k < 8; k++) S.summon(best[1] + k % 4, best[2] + (k >> 2)); S.simulate(5);
  const v = S.village, sites = []; w.get(v.storage, 'Structure').kind = 'camp'; g.buildVersion++;
  for (let k = 0; k < N; k++) { const at = H.hutSite(g, v); if (!at) break; B.placePlan(g, at[0], at[1], B.BUILD.HUT, v.id ?? 0); for (let dy = -3; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) R.strip(g, (at[1] + dy) * W + at[0] + dx, S.clock.tick); R.buildNow(w, g, v, at[1] * W + at[0], S.clock.tick); sites.push([...at, at.why]); S.simulate(300); }
  // el sendero nuevo se traza cada 600 pasos: por eso se deja pasar un rato entre casa y casa
  const out = { casas: sites, pegadas: sites.filter(a => sites.some(c => c[1] === a[1] && Math.abs(c[0] - a[0]) === 4)).length, encimado: S.overlaps() };
  out.sinPaso = sites.filter(([x, y]) => !P.findPath(g, x, y + 1, v.center[0], v.center[1] + 3, { adjacent: true, maxNodes: 9000 })).length;
  const all = [v.center, ...sites], mx = all.reduce((a, p) => a + p[0], 0) / all.length, my = all.reduce((a, p) => a + p[1], 0) / all.length, c = S.cam, s = document.querySelector('.stage'); c.z = 5; c.x = s.clientWidth / 2 - mx * 30; c.y = s.clientHeight / 2 - my * 30; for (let i = 0; i < 160; i++) S.draw();
  // Se prende una casa de hilera y se mira si pasa a una de al lado antes de apagarse, sin viento, sin lluvia, sin pasto seco y sin que nadie la apague.
  const row = sites.filter(a => sites.some(c => c[1] === a[1] && Math.abs(c[0] - a[0]) === 4)), rng = (x => () => (x = (x * 16807) % 2147483647) / 2147483647)(7); g.fire ??= new Uint16Array(W * g.h); g.burnt ??= new Uint8Array(W * g.h); g.tree.fill(0); g.bush.fill(0); g.storm = null; let pasa = 0, step = Math.ceil(S.clock.tick / 10) * 10;
  for (let k = 0; k < F && row.length; k++) {
    const a = row[k % row.length]; g.fire.fill(0); g.grass.fill(0); g.fireList = []; FI.ignite(g, a[1] * W + a[0], step, 'house');
    for (let t = 0; t < 60; t++) { FI.fireSystem(g, rng, step, w); if (g.fireList.some(i => Math.abs(i % W - a[0]) >= 3 && Math.abs(i % W - a[0]) <= 5 && Math.abs((i / W | 0) - a[1]) < 3)) { pasa++; break; } }
    for (const h of v.huts) w.get(h, 'Structure').char = 0;
  }
  out.fuego = `${pasa} de ${row.length ? F : 0}`;
  return out;
}, [+casas, +fuegos]);
console.log(JSON.stringify(r)); await pag.screenshot({ path: path.join(sale, `hileras-${semilla}.png`) }); console.log(errs.join('\n')); await nav.close(); srv.close(); process.exit(errs.length ? 1 : 0);
