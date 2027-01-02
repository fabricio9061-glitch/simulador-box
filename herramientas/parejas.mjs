// ¿Viven juntas las parejas? Seis pueblos (uno de cada raza) unos días: de cada pareja, si comparte casa, si está repartida en dos, si uno duerme afuera o si los dos.
//   node herramientas/parejas.mjs SEMILLA DIAS carpeta      RAIZ=otra carpeta mide otra versión
// Con «escena» en vez de los días arma el caso de la captura (una casa de tres camas, dos parejas) y saca la foto de la ficha de la casa.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '2', sale = '/tmp/parejas'] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, locale: 'es' }), errs = new Set(); pag.on('pageerror', e => errs.add(String(e.stack ?? e).slice(0, 500)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const escena = dias === 'escena';
await pag.evaluate(gs => {
  const S = __sb, g = S.grid, W = g.w, c = [], out = []; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); for (const min of [36, 28.8, 21.6, 16.2]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]); }
  out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); }); S.simulate(5);
  window.mira = () => {
    const w = S.world, R = {}, done = new Set();
    for (const e of w.query('Person', 'Home', 'Health')) {
      const p = w.get(e, 'Family')?.partner, r = w.get(e, 'Person').race ?? 'gente', o = R[r] ??= { juntos: 0, repartidos: 0, unoAfuera: 0, losDosAfuera: 0, afueraSinPareja: 0, alLado: 0 }, has = q => { const h = w.get(q, 'Home')?.hut; return h != null && w.has(h, 'Structure') ? h : null; };
      if (p == null || !w.has(p, 'Home')) { if (has(e) == null) o.afueraSinPareja++; continue; } if (done.has(e)) continue; done.add(p);
      const a = has(e), b = has(p); if (a == null && b == null) { o.losDosAfuera++; const P = w.get(e, 'Position'), Q = w.get(p, 'Position'); if (w.get(e, 'Brain').asleep && w.get(p, 'Brain').asleep && Math.hypot(P.x - Q.x, P.y - Q.y) < 2) o.alLado++; } else if (a == null || b == null) o.unoAfuera++; else if (a === b) o.juntos++; else o.repartidos++;
    }
    for (const h of w.query('Structure')) { const s = w.get(h, 'Structure'); if (s.kind !== 'hut' || !(s.beds > 0)) continue; const v = [S.village, ...(S.village?.rivals ?? [])].find(v => v && (v.id ?? 0) === (s.village ?? 0)), o = R[v?.race ?? 'gente']; if (o) { o.casas = (o.casas ?? 0) + 1; o.camasVacias = (o.camasVacias ?? 0) + Math.max(0, s.beds - s.owners.length); } }
    return R;
  };
  window.dicen = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean).flatMap(v => (v.log ?? []).filter(l => /lugar en|dejó su cama/.test(l.text)).map(l => `${v.race ?? 'gente'} · día ${l.day}: ${l.text}`));
}, escena ? ['human:4'] : ['human:12', 'orc:10', 'elf:10', 'dwarf:10', 'alien:10', 'neander:10']);
if (!escena) {
  const suma = {}, txt = new Set();
  for (let k = 0; k < +dias * 12; k++) { await pag.evaluate(() => { for (let i = 0; i < 3; i++) __sb.simulate(100); }); const R = await pag.evaluate(() => mira()); for (const r in R) for (const q in R[r]) { const o = suma[r] ??= {}; o[q] = (o[q] ?? 0) + R[r][q]; } for (const t of await pag.evaluate(() => dicen())) txt.add(t); }
  console.log('suma de todas las miradas (cada 300 pasos)'); console.table(suma); console.log('al final'); console.table(await pag.evaluate(() => mira())); console.log([...txt].join('\n'));
} else {
  const r = await pag.evaluate(async () => {
    const S = __sb, w = S.world, g = S.grid, v = S.village, V = (document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/) ?? [''])[0], m = f => import(`/src/${f}.js`), [H, B] = await Promise.all(['world/housing', 'world/build'].map(m)), R = await import(`/src/world/raise-works.js${V}`);
    w.get(v.storage, 'Structure').kind = 'camp'; v.auto = false; const at = H.hutSite(g, v); B.placePlan(g, at[0], at[1], B.BUILD.HUT, v.id ?? 0); for (let dy = -3; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) R.strip(g, (at[1] + dy) * g.w + at[0] + dx, S.clock.tick); R.buildNow(w, g, v, at[1] * g.w + at[0], S.clock.tick);
    const L = [...w.query('Person')], h = v.huts[0], s = w.get(h, 'Structure'); s.level = 2; s.beds = 3; s.name = 'Casa de madera'; s.owners = []; [['Leonel', 'M'], ['Eva', 'F'], ['Dante', 'M'], ['Carmen', 'F']].forEach(([n, x], k) => { const e = L[k]; w.get(e, 'Person').name = n; w.get(e, 'Sex').sex = x; w.get(e, 'Age').ticks = 90000; w.get(e, 'Family').partner = L[k ^ 1]; w.get(e, 'Home').hut = k < 3 ? h : null; if (k < 3) s.owners.push(e); });
    const was = mira().gente; for (let i = 0; i < 4; i++) S.simulate(100); window.casa = h; return { antes: was, despues: mira().gente, dicen: dicen() };
  });
  console.log(JSON.stringify(r, null, 1)); await pag.evaluate(() => { const c = __sb.cam, s = document.querySelector('.stage'), p = __sb.world.get(casa, 'Position'); c.z = 7; c.x = s.clientWidth / 2 - p.x * 42; c.y = s.clientHeight / 2 - p.y * 42; __sb.select(casa); __sb.draw(); }); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(sale, 'casa.png') });
}
console.log([...errs].join('\n') || 'sin errores'); await nav.close(); srv.close(); process.exit(errs.size ? 1 : 0);
