// Un hogar para cada uno: la ficha dice cuántos entran en cada casa, también en obra (casas).
//   node herramientas/hogar.mjs refugio SEMILLA carpeta    los sin casa se arman el refugio solos, desde la tarde hasta que duermen; y una lámina con el de cada raza
//   node herramientas/hogar.mjs pueblos SEMILLA carpeta    un día con las seis razas: quién se hizo refugio, quién duerme adentro, qué quedó encimado y una foto de cada uno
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
  window.foto = (e, z = 6) => { const c = S.cam, s = document.querySelector('.stage'), p = S.world.get(e, 'Position'), cel = innerWidth < 500; c.z = z; c.x = s.clientWidth * (cel ? 0.5 : 0.7) - p.x * 6 * z; c.y = s.clientHeight * (cel ? 0.25 : 0.55) - p.y * 6 * z; S.select(e); S.ficha(); S.draw(); };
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
if (parte === 'refugio') {
  const shot = n => pag.screenshot({ path: path.join(sale, n) });
  await pag.evaluate(async () => {
    const R = await MV('render/lean-to'), c = document.createElement('canvas'), x = c.getContext('2d'); c.id = 'lamina'; c.width = 1000; c.height = 700; c.style.cssText = 'position:fixed;inset:0;width:1000px;height:700px;z-index:99999;image-rendering:pixelated'; x.fillStyle = '#7fa65a'; x.fillRect(0, 0, 1000, 700); x.imageSmoothingEnabled = false;
    [null, 'elf', 'dwarf', 'orc', 'neander', 'alien'].forEach((m, k) => { const X = (k % 3) * 330 + 10, Y = (k / 3 | 0) * 350; x.drawImage(R.leanArt(m, 1, 0, 2, k), X, Y, 324, 204); x.drawImage(R.leanArt(m, 0.45), X, Y + 215, 108, 68); x.drawImage(R.leanArt(m, 0.75), X + 108, Y + 215, 108, 68); x.drawImage(R.leanArt(m, 1, 1, 1), X + 216, Y + 215, 108, 68); });
    document.body.append(c);
  });
  await shot('razas.png'); await pag.evaluate(() => document.querySelector('#lamina').remove());
  await pag.evaluate(() => { const S = __sb, [, x, y] = lugar; for (let i = 0; i < 8; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1); S.simulate(5); });
  for (let h = 0; h < 32; h++) {
    const r = await pag.evaluate(async () => {
      const S = __sb, w = S.world; S.simulate(150); const { nameOf } = await M('world/family'), L = [...w.query('Structure')].filter(e => w.get(e, 'Structure').kind === 'leanto');
      const N = await M('world/no-overlap'); window.uno = L[0];
      return { h: S.clock.hour?.toFixed(1), dia: S.clock.day, casas: S.village.huts.length, ref: L.map(e => { const s = w.get(e, 'Structure'); return `${s.done.toFixed(2)}(${s.who.map(o => nameOf(w, o) + (w.get(o, 'Brain').inside ? '*' : ''))})`; }).join(' '), gente: [...w.query('Person', 'Brain')].map(e => w.get(e, 'Brain').label).join(' / '), enc: JSON.stringify(N.overlaps(S.grid, w)) };
    });
    console.log(r.dia, r.h, 'casas', r.casas, '|', r.ref, '|', r.gente, '|', r.enc);
    if (r.ref && h % 2 === 0) { await pag.evaluate(() => foto(uno, 6)); await pag.waitForTimeout(250); await shot(`h${h}.png`); }
  }
}
if (parte === 'pueblos') {
  await pag.evaluate(gs => {
    const S = __sb, g = S.grid, W = g.w, c = [], out = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]); for (const min of [36, 28, 21, 16]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
    out.forEach(([x, y], k) => { for (let i = 0; i < 6; i++) S.summon(x + i % 3 - 1, y + (i / 3 | 0) - 1, gs[k] ?? undefined); });
  }, [null, 'orc', 'elf', 'dwarf', 'alien', 'neander']);
  let fin; const foto1 = new Set();
  for (let k = 0; k < 21; k++) {
    fin = await pag.evaluate(async () => {
      const S = __sb, w = S.world, N = await M('world/no-overlap'), R = {}; S.simulate(150); window.uno = {};
      for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.kind !== 'leanto') continue; const r = s.make ?? 'gente', o = R[r] ??= { hechos: 0, aMedias: 0, duermen: 0 }; s.done >= 1 ? o.hechos++ : o.aMedias++; const n = s.who.filter(x => w.get(x, 'Brain')?.inside).length; o.duermen += n; if (n) uno[r] = e; }
      return { h: S.clock.hour.toFixed(1), R, listos: Object.keys(uno), enc: Object.entries(N.overlaps(S.grid, w)).filter(([k]) => k.includes('leanto')) };
    });
    console.log(fin.h, JSON.stringify(fin.R), JSON.stringify(fin.enc));
    for (const r of fin.listos) if (!foto1.has(r)) { foto1.add(r); await pag.evaluate(r => foto(uno[r], 8), r); await pag.waitForTimeout(250); await pag.screenshot({ path: path.join(sale, `pueblo-${r}.png`) }); }
  }
}
console.log([...errs].join('\n') || 'sin errores'); await nav.close(); srv.close(); process.exit(errs.size ? 1 : 0);
