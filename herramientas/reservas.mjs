// Las reservas de grasa (world/reserves.js): node herramientas/reservas.mjs [semilla] [días] [carpeta]
// Primero, sin comer: cuántos días aguanta cada especie gorda y flaca. Después deja correr la isla y dice cómo quedó cada una (cuántos, panza, grasa, muertos de hambre),
// guarda y abre, y saca la ficha de algunas. Con REPO=otra/carpeta mide otra versión del juego (sin las pruebas de la grasa).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [semilla = '2026', dias = '2', carpeta = '/tmp/reservas'] = process.argv.slice(2), RAIZ = path.resolve(process.env.REPO ?? path.join(import.meta.dirname, '..'));
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const s = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => s.listen(0, '127.0.0.1', o)); await mkdir(carpeta, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2, locale: 'es-AR' }), errs = [];
pag.on('pageerror', e => errs.push(String(e))); pag.on('console', m => m.type() === 'error' && errs.push(m.text()));
await pag.addInitScript(data => { window.claude = { hot: { data } }; }, { seed: +semilla, size: 1, fauna: 1 });
await pag.goto(`http://127.0.0.1:${s.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 120000 });
await pag.evaluate(() => { __sb.clock.speed = 0; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
if (!process.env.REPO) console.log('días sin comer hasta morir (flaco / gordo):', await pag.evaluate(async () => {
  const { vitalsSystem } = await import(new URL('src/world/vitals.js', location.href).href), { stores } = await import(new URL('src/world/reserves.js', location.href).href), out = {};
  for (const k of new Set(__sb.grid.critters.map(c => c.k))) if (stores(k)) out[k] = [0, 1].map(fat => { const c = { k, x: 1, y: 1, s: 'x', vf: 0.9, vh: 1, ve: 1, vw: 1, vs: 1, fat, warm: 1, ph: 0.3, sex: 'M' }, g = { critters: [c], bugs: [], w: 9 }; let t = 0; while (c.vh > 0 && t < 3600 * 60) { t += 20; c.vw = 1; vitalsSystem(g, t); } return +(t / 3600).toFixed(1); });
  return JSON.stringify(out);
}));
const mira = () => pag.evaluate(() => { const o = {}; for (const c of __sb.grid.critters) { if (c.gone) continue; const r = o[c.k] ??= [0, 0, 0, 0]; r[0]++; r[1] += c.vf ?? 0; r[2] += c.fat ?? 0; r[3] += c.vf < 0.12; } for (const k in o) { const r = o[k]; r[1] = +(r[1] / r[0]).toFixed(2); r[2] = +(r[2] / r[0]).toFixed(2); } return { o, hambre: __sb.grid.starved ?? {} }; });
console.log('empieza', JSON.stringify(await mira()));
for (let d = 0; d < +dias * 6; d++) await pag.evaluate(() => { __sb.simulate(600); });
console.log(`día ${dias} (cuántos, panza, grasa, con la panza vacía)`, JSON.stringify(await mira()));
if (!process.env.REPO) {
  for (const k of ['polar', 'seal', 'penguin', 'turtle', 'squirrel', 'pfish']) {
    const ok = await pag.evaluate(k => { const c = __sb.grid.critters.find(c => c.k === k && !c.gone && !c.young); if (!c) return false; __sb.cam.x = c.x; __sb.cam.y = c.y; __sb.select(null, { k: 'critter', o: c }); __sb.ficha(); return true; }, k);
    await pag.waitForTimeout(150); if (ok) await pag.locator('#panel').screenshot({ path: path.join(carpeta, `${k}.png`) });
  }
  console.log('guardar:', await pag.evaluate(() => {
    const c = __sb.grid.critters.find(c => c.k === 'polar'); if (!c) return 'sin osos'; const visto = new Set(), hay = [];
    const busca = o => { if (!o || typeof o !== 'object' || visto.has(o) || visto.size > 2e5) return; visto.add(o); if (o.k === 'polar' && 'vf' in o) hay.push(o.fat); for (const v of o instanceof Map ? o.values() : Object.values(o)) busca(v); };
    const t = __sb.snapshot(); busca((typeof t === 'string' ? JSON.parse(t) : t).critters ?? t); return `vive ${c.fat}, guardado ${hay}`; }));
}
console.log('errores:', errs.length, errs.slice(0, 4)); await nav.close(); s.close();
