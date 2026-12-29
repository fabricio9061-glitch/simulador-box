// Juega DIAS días con dos aldeas, sin nada (nada) o con un dragón y la nave nodriza llamada dos veces por día (ambos):
//   node herramientas/medir-dragon.mjs SEMILLA DIAS nada|ambos     (unos 40 s reales por día). A mitad de cada día guarda y abre la partida.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, modo] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async modo => {
  const S = __sb, g = S.grid, W = g.w, H = g.h; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const c = []; for (let y = 8; y < H - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 150) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const A = c[0], B = c.find(q => Math.hypot(q[1] - A[1], q[2] - A[2]) > 40) ?? c.at(-1), at = [A, B].map(q => [q[1], q[2]]);
  at.forEach(([x, y], k) => { for (let i = 0; i < [8, 6][k]; i++) S.summon(x + i % 3, y + (i / 3 | 0)); });
  if (modo === 'ambos') { const { releaseHunter } = await import(new URL('src/world/critters.js', location.href).href), { makeRng } = await import(new URL('src/core/rng.js', location.href).href); releaseHunter(g, 'dragon', at[0][0] + 10, at[0][1], makeRng(5), S.world); }
  window.M = { at, raro: {}, est: {}, vuelta: 0 };
  M.mira = () => { const w = S.world, D = S.grid.critters.filter(o => o.k === 'dragon' && !o.gone); for (const o of D) { M.est[o.s] = (M.est[o.s] ?? 0) + 1; if (o.hold != null && w.get(o.hold, 'Mover')?.aloft?.by !== 'dragon') uno('sostiene a nadie'); if (!Number.isFinite(o.x + o.y + (o.z ?? 0))) uno('sin lugar'); }
    for (const e of w.query('Mover')) { const A = w.get(e, 'Mover').aloft; if (A?.by === 'dragon' && !D.some(o => o.hold === e)) uno('cuelga de nadie'); if (A?.by === 'nave' && !S.grid.nave) uno('quedó en una nave que ya no está'); } };
  const uno = k => { M.raro[k] = (M.raro[k] ?? 0) + 1; };
}, modo);
for (let d = 0; d < +dias; d++) {
  for (let h = 0; h < 18; h++) await pag.evaluate(([h, modo, d]) => {
    if (modo === 'ambos' && (h === 3 || h === 12)) { const [x, y] = M.at[(d + (h > 5)) % 2]; __sb.ship(x, y); }
    if (h === 9) { const r = __sb.snapshot(); if (!__sb.load(r)) throw new Error('no abre'); M.vuelta++; __sb.clock.speed = 0; }
    for (let i = 0; i < 20; i++) { __sb.simulate(10); M.mira(); }
  }, [h, modo, d]);
  console.log(await pag.evaluate(([modo, d]) => { const w = __sb.world, n = {}, g = __sb.grid; for (const e of w.query('Species', 'Health')) { const k = w.get(e, 'Species').id; n[k] = (n[k] ?? 0) + 1; }
    const D = g.critters.find(o => o.k === 'dragon' && !o.gone); return `${modo} día ${d + 1} ${JSON.stringify(n)} dragón ${D ? `${D.s} hambre ${(D.vf ?? 0).toFixed(2)} vida ${(D.vh ?? 1).toFixed(2)}` : '-'} raro ${JSON.stringify(M.raro)}`; }, [modo, d]));
}
console.log(modo, await pag.evaluate(() => JSON.stringify({ estados: M.est, guardadas: M.vuelta, dragon: Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /^dragon[A-Z]/.test(k))), nave: { ...__sb.grid.naveLog, minds: undefined }, muertes: __sb.stats.deathsOf?.human, vaca: __sb.stats.deathsOf?.cow, oveja: __sb.stats.deathsOf?.sheep })));
await nav.close(); srv.close(); if (malo.length) { console.log('ERRORES', [...new Set(malo)].slice(0, 8)); process.exit(1); } console.log('Sin errores.');
