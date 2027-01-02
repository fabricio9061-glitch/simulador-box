// Un hogar para cada uno: la ficha dice cuántos entran en cada casa, también en obra (casas).
//   node herramientas/hogar.mjs casas SEMILLA carpeta      CEL=1, pantalla de celular
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [parte = 'casas', semilla = '777', sale = '/tmp/hogar'] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: process.env.CEL ? { width: 390, height: 780 } : { width: 1000, height: 700 }, deviceScaleFactor: 2, locale: 'es' }), errs = new Set(); pag.on('pageerror', e => errs.add(String(e.stack ?? e).slice(0, 500)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w; S.clock.speed = 0; window.requestAnimationFrame = () => 0; let best = [0];
  for (let y = 10; y < g.h - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { let n = 0; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > best[0]) best = [n, x, y]; }
  window.lugar = best; const V = (document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/) ?? [''])[0]; window.M = f => import(`/src/${f}.js`); window.MV = f => import(`/src/${f}.js${V}`);
  window.foto = (e, z = 6) => { const c = S.cam, s = document.querySelector('.stage'), p = S.world.get(e, 'Position'), cel = innerWidth < 500; c.z = z; c.x = s.clientWidth * (cel ? 0.5 : 0.36) - p.x * 6 * z; c.y = s.clientHeight * (cel ? 0.25 : 0.55) - p.y * 6 * z; S.select(e); S.ficha(); S.draw(); };
});
if (parte === 'casas') {
  const casas = await pag.evaluate(async () => {
    const S = __sb, w = S.world, g = S.grid, [, x, y] = lugar; for (let i = 0; i < 14; i++) S.summon(x + i % 5 - 2, y + (i / 5 | 0) - 1); S.simulate(5);
    const v = S.village, H = await M('world/housing'), B = await M('world/build'), R = await MV('world/raise-works'), P = await M('world/pottery'); w.get(v.storage, 'Structure').kind = 'camp'; v.auto = false;
    for (let k = 0; k < 4; k++) { const at = H.hutSite(g, v); if (!at) break; B.placePlan(g, at[0], at[1], B.BUILD.HUT, v.id ?? 0); for (let dy = -3; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) R.strip(g, (at[1] + dy) * g.w + at[0] + dx, S.clock.tick); R.buildNow(w, g, v, at[1] * g.w + at[0], S.clock.tick); }
    const L = [...w.query('Person')]; for (const e of L) { w.get(e, 'Home').hut = null; } for (const h of v.huts) w.get(h, 'Structure').owners = [];
    const set = (h, lv, n) => { const s = w.get(h, 'Structure'), D = H.LEVELS[lv]; s.level = lv; s.beds = D.beds; s.name = D.name; s.owners = L.splice(0, n); s.owners.forEach((e, i) => { w.get(e, 'Home').hut = h; w.get(e, 'Age').ticks = i < 2 ? 90000 : 4000; w.get(e, 'Sex').sex = i % 2 ? 'F' : 'M'; if (i > 1) Object.assign(w.get(e, 'Family'), { father: s.owners[0], mother: s.owners[1] }); }); w.get(s.owners[0], 'Family').partner = s.owners[1]; w.get(s.owners[1], 'Family').partner = s.owners[0]; };
    [[1, 3], [2, 4], [3, 4], [1, 3]].forEach(([lv, n], k) => v.huts[k] != null && set(v.huts[k], lv, n)); if (v.huts[3] != null) w.get(v.huts[3], 'Structure').upgrade = { to: 2, have: { wood: 3 }, work: 60 };
    return v.huts;
  });
  for (const [k, h] of casas.entries()) { await pag.evaluate(h => foto(h), h); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(sale, `casa${k + 1}.png`) }); console.log(k + 1, await pag.evaluate(() => document.querySelector('#panel')?.innerText.replace(/\s+/g, ' ').slice(0, 300))); }
}
console.log([...errs].join('\n') || 'sin errores'); await nav.close(); srv.close(); process.exit(errs.size ? 1 : 0);
