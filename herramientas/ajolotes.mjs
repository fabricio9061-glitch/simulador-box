// Los ajolotes, medidos: node herramientas/ajolotes.mjs CARPETA SEMILLA DIAS [cuántos] [capturas]
// Suelta esa cantidad (26) de a dos por lago y anota por día, en cada lago, grandes, crías (y cuántas ya pasaron de la mitad del tamaño, que es cuando dejan
// de comérselas), huevos y el lugar que sienten (axoRoom); y de qué murieron. Con SECO=1 suelta uno en el desierto con sol, uno con lluvia, uno en la arena del
// mar y uno en el barro de un lago, y dice qué le pasó a cada uno. CUANTOS=0 no suelta.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias, cuantos = '26', fotos = ''] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const s = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => s.listen(0, '127.0.0.1', o)); const base = `http://127.0.0.1:${s.address().port}/`;
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: fotos ? 2 : 1 }), errs = [];
pag.on('pageerror', e => errs.push(String(e.stack ?? e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && errs.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(base + '?jugar&sprites=2d'); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
await pag.evaluate(async () => {
  __sb.clock.speed = 0; const url = performance.getEntriesByType('resource').map(r => r.name).filter(n => /world\/axolotls\.js/.test(n)).pop() ?? new URL('src/world/axolotls.js' + document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], location.href).href;
  const A = await import(url), g = __sb.grid, M = window.__a = { A, muertes: {}, dead: new Map() }, d0 = globalThis.__sbDeath;
  globalThis.__sbDeath = (c, w) => { if (c.k === 'axolotl') { M.dead.set(c, [w, __sb.clock.tick]); const k = `${c.young ? 'cría' : 'grande'}: ${w}`; M.muertes[k] = (M.muertes[k] ?? 0) + 1; } return d0?.(c, w); };
  M.wet = L => L.tiles.filter(i => g.lakeWet[i]);
  M.day = () => { const all = g.critters.filter(c => c.k === 'axolotl' && !c.gone), by = {};
    for (const c of all) { const o = by[c.s === 'land' ? 'tierra' : c.L] ??= { g: 0, c: 0, m: 0 }; c.young ? (o.c++, (c.sz > 0.5) && o.m++) : o.g++; }
    for (const e of A.eggsOf(g)) (by[e.L] ??= { g: 0, c: 0, m: 0 }).h = (by[e.L].h ?? 0) + e.n;
    for (const k in by) if (g.lakes[k]) { by[k].casillas = M.wet(g.lakes[k]).length; by[k].lugar = A.axoRoom(g, g.lakes[k]); }
    const t = { grandes: all.filter(c => !c.young).length, crias: all.filter(c => c.young).length, medianas: all.filter(c => c.young && c.sz > 0.5).length, huevos: A.eggsOf(g).reduce((a, e) => a + e.n, 0) };
    return { t, by, eth: Object.fromEntries(Object.entries(g.eth ?? {}).filter(([k]) => k.startsWith('ajol'))), muertes: M.muertes }; };
});
if (process.env.SECO) {
  const r = await pag.evaluate(async () => {
    const g = __sb.grid, { A } = __a, D = await import(new URL('src/world/desert.js', location.href).href), out = [];
    const lake = (x, y) => { let b = 99; for (const L of g.lakes) if (!L.sea) for (const i of L.tiles) if (g.lakeWet[i]) b = Math.min(b, Math.hypot(i % g.w - x, (i / g.w | 0) - y)); return b; };
    let des = null, dd = 0, mud = null, near = null; for (let y = 2; y < g.h - 2; y++) for (let x = 2; x < g.w - 2; x++) { const i = y * g.w + x; if (g.lakeWet[i] || !g.walkable?.(x, y) && g.walkable) continue; const d = lake(x, y); if (D.inDesert(g, x, y)) { if (d > dd) { dd = d; des = [x, y]; } if (d > 6 && d < 9) near ??= [x, y]; } }
    const test = (n, p, hour, w, hold) => { if (!p) { out.push([n, 'no hay lugar']); return; }
      while (Math.abs((__sb.clock.tick % 3600) / 150 - hour) > 0.5) __sb.simulate(50);
      g.weather = w; A.releaseAxolotl(g, p[0], p[1], Math.random, __sb.clock.tick); const c = g.critters[g.critters.length - 1], t0 = __sb.clock.tick, k = c.k; let agua = null, piel = 0;
      while (!c.gone && __sb.clock.tick - t0 < 5400) { g.weather = w; __sb.simulate(10); if (hold && !c.gone) { c.x = p[0] + .5; c.y = p[1] + .5; } piel = Math.max(piel, c.dry ?? 0); if (c.s !== 'land' && agua == null) { agua = (__sb.clock.tick - t0) / 150; if (agua > .2) break; } }
      out.push([n, k, `lago a ${lake(...p).toFixed(1)}`, c.gone ? `murió a las ${((__sb.clock.tick - t0) / 150).toFixed(1)} horas: ${__a.dead.get(c)?.[0]}` : agua != null ? `llegó al agua en ${agua.toFixed(1)} horas, piel ${piel | 0}` : 'sigue afuera', c.x.toFixed(1) + ',' + c.y.toFixed(1)]); if (!c.gone) c.gone = true; };
    test('desierto, sol, 11 h', des, 11, 'clear'); test('desierto, noche', des, 21, 'clear'); test('desierto, lluvia', des, 11, 'rain'); test('desierto, lago cerca', near, 11, 'clear');
    const sh = g.lakes.filter(L => !L.sea && L.level > .5).flatMap(L => L.tiles).map(i => [i % g.w + 1, i / g.w | 0]).find(([x, y]) => !g.lakeWet[y * g.w + x]); test('barro de la orilla (sin dejarlo ir)', sh, 11, 'clear', true); return out; });
  for (const l of r) console.log(l.join(' · '));
}
if (+cuantos) console.log('Sueltos:', await pag.evaluate(n => { const g = __sb.grid, L = g.lakes.filter(q => !q.sea && q.level > .5 && __a.wet(q).length > 2).sort((a, b) => __a.wet(b).length - __a.wet(a).length); let k = 0;
  const sexo = {}; for (; k < n; k++) { const q = L[(k >> 1) % L.length], w = __a.wet(q), i = w[(k * 7 + 3) % w.length]; __a.A.releaseAxolotl(g, i % g.w, i / g.w | 0, Math.random, __sb.clock.tick); const c = g.critters[g.critters.length - 1]; c.sex = k % 2 ? 'M' : 'F'; } return `${k} en ${L.length} lagos de ${L.map(q => __a.wet(q).length).join(', ')} casillas`; }, +cuantos));
const t0 = Date.now(); if (fotos) await mkdir(fotos, { recursive: true });
for (let d = 1; d <= +dias; d++) { await pag.evaluate(() => { for (let i = 0; i < 72; i++) __sb.simulate(50); }); const r = await pag.evaluate(() => __a.day());
  console.log(`isla ${semilla} día ${d} (${(Date.now() - t0) / 1000 | 0} s)`, JSON.stringify(r.t), '\n  lagos', JSON.stringify(r.by), '\n ', JSON.stringify(r.eth), '\n  muertes', JSON.stringify(r.muertes)); }
if (fotos) { const foto = async (n, q, z) => { const ok = await pag.evaluate(([q, z]) => { const g = __sb.grid, a = g.critters.filter(c => c.k === 'axolotl' && !c.gone && c.s !== 'land'), p = q === 'huevos' ? __a.A.eggsOf(g)[0] : q === 'cria' ? a.find(c => c.young) : a.find(c => !c.young); if (!p) return false; const t = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = t.clientWidth / 2 - p.x * 6 * z; c.y = t.clientHeight / 2 - p.y * 6 * z; return true; }, [q, z]); if (!ok) { console.log('sin', n); return; } await pag.waitForTimeout(2500); await pag.screenshot({ path: path.join(fotos, n + '.png') }); };
  await foto('grande', 'grande', 12); await foto('cria', 'cria', 14); await foto('huevos', 'huevos', 14); }
if (errs.length) console.log('ERRORES', [...new Set(errs)].slice(0, 5)); await nav.close(); s.close();
