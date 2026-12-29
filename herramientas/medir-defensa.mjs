// Un campamento de 10 obligado a quedarse, con leones, osos o lobos al lado: cuántos mueren, de qué, y cuánto pelean los guardias.
//   node herramientas/medir-defensa.mjs CARPETA_DEL_JUEGO SEMILLA DIAS lion|bear|wolf CUANTOS
// Con otra CARPETA (una copia de la versión anterior) se compara antes y después.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [dir, semilla, dias, bicho, cuantos] = process.argv.slice(2), RAIZ = path.resolve(dir), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 700, height: 500 } }), malo = []; pag.setDefaultTimeout(600000); pag.setDefaultNavigationTimeout(600000);
pag.on('pageerror', e => malo.push(e.stack ?? String(e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
const t0 = Date.now(), seg = () => Math.round((Date.now() - t0) / 1000);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 600000 });
console.log(`abrió en ${seg()} s`);
await pag.evaluate(async ([bicho, n]) => {
  const S = __sb, g = S.grid, W = g.w, H = g.h; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const c = []; for (let y = 8; y < H - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let k = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) k++; if (k > 150) c.push([k, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const [, x, y] = c[0];
  for (let i = 0; i < 10; i++) S.summon(x + i % 3, y + (i / 3 | 0));
  const { spawnAnimal } = await import(new URL('src/entities/spawn.js', location.href).href), { makeRng } = await import(new URL('src/core/rng.js', location.href).href), r = makeRng(7);
  const out = []; for (let k = 0; out.length < n && k < 400; k++) { const a = r() * 6.28, d = 9 + r() * 5, X = Math.floor(x + Math.cos(a) * d), Y = Math.floor(y + Math.sin(a) * d); if (g.inside(X, Y) && g.passable(X, Y)) out.push(spawnAnimal(S.world, r, bicho, X + 0.5, Y + 0.5, { ageFrac: 0.35, sex: out.length % 2 ? 'M' : 'F' })); }
  window.M = { known: new Map(), muertes: [], bichos: out, puestos: out.length, huye: 0, suyos: 0, defiende: 0, planta: 0 };
  M.mira = () => { const w = S.world, ahora = new Set();
    for (const v of [S.village, ...(S.village?.rivals ?? [])]) if (v?.center) v.stay = S.clock.tick;      // decidieron quedarse
    for (const e of w.query('Person', 'Health')) { if (w.has(e, 'Carcass')) continue; ahora.add(e); const j = w.get(e, 'Brain').job; M.known.set(e, { sol: w.has(e, 'Soldier'), cause: w.get(e, 'Health').cause, job: j?.type });
      if (j?.type === 'Flee') M.huye++; if (j?.label === 'Corriendo hacia los suyos') M.suyos++; if (j?.type === 'Defend') M.defiende++; if (j?.type === 'Stand') M.planta++; }
    for (const [e, o] of M.known) if (!ahora.has(e)) { M.known.delete(e); M.muertes.push(`${(S.clock.tick / 3600).toFixed(1)}:${o.sol ? 'guardia' : 'vecino'}:${o.cause}:${o.job}`); } };
}, [bicho, +cuantos]);
for (let d = 0; d < +dias; d++) {
  for (let h = 0; h < 18; h++) await pag.evaluate(() => { for (let i = 0; i < 20; i++) { __sb.simulate(10); M.mira(); } });
  console.log(`día ${d + 1} (${seg()} s) ` + await pag.evaluate(() => { const w = __sb.world, eth = __sb.grid.eth ?? {}; let sol = 0; for (const e of w.query('Person', 'Soldier')) sol++;
    return JSON.stringify({ vivos: M.known.size, guardias: sol, bichosVivos: `${M.bichos.filter(e => w.has(e, 'Health') && !w.has(e, 'Carcass')).length}/${M.puestos}`, muertes: M.muertes, huye: M.huye, haciaLosSuyos: M.suyos, defiende: M.defiende, planta: M.planta, cuentas: Object.fromEntries(Object.entries(eth).filter(([k]) => /^(guardiaNoSale|golpea:|loCorren:|loMatan:|sePlanta:|ayuda:|guardia:)/.test(k))) }); }));
}
await nav.close(); srv.close(); if (malo.length) { console.log('ERRORES', [...new Set(malo)].slice(0, 8)); process.exit(1); } console.log('Sin errores.');
