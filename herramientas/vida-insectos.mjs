// Cuánto viven los insectos y si alcanza para que sigan: node herramientas/vida-insectos.mjs [semilla] [días]   (REPO=carpeta para medir otra versión)
// Cada medio día, cuántos hay de cada uno (y de los que se los comen); al final, de qué murieron, a qué edad los que murieron de viejos, y si al guardar y abrir queda igual.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(process.env.REPO ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), [semilla = '2026', dias = '3'] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 900, height: 600 }, locale: 'es-UY' }); let mal = 0;
p.on('pageerror', e => { mal++; console.log('ERROR', e.stack); });
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing && __sb.grid?.critters, null, { timeout: 90000 });
await p.evaluate(() => {
  __sb.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const M = window.__mu = {}, d = globalThis.__sbDeath, BUG = new Set(['bee', 'ant', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'beetle', 'spider', 'dragonfly', 'torito', 'worm']);
  globalThis.__sbDeath = (c, por) => { if (BUG.has(c.k)) { const o = M[c.k] ??= { total: 0, viejos: [] }; o.total++; o[por] = (o[por] ?? 0) + 1; if (por === 'vejez') o.viejos.push((c.sex === 'M' ? 'm' : 'h') + (((c.age ?? 0)) / 3600).toFixed(1)); } return d?.(c, por); };
});
const cuenta = () => p.evaluate(() => {
  const g = __sb.grid, n = {}, mas = k => { n[k] = (n[k] ?? 0) + 1; };
  for (const b of g.bugs) if (!b.gone && b.k !== 'bee' && b.k !== 'ant' && b.k !== 'termite') mas(b.k);
  n.huevosMariposa = (g.bugLife?.eggs ?? []).filter(e => e.k === 'butterfly').reduce((t, e) => t + e.n, 0); n.huevosLibelula = (g.bugLife?.dfEggs ?? []).reduce((t, e) => t + e.n, 0);
  n.abejas = g.hives.reduce((t, h) => t + h.bees, 0); n.panales = g.hives.length; n.hormigas = (g.anthills ?? []).reduce((t, a) => t + a.ants, 0);
  const caza = {}; for (const c of g.critters) if (!c.gone && ['frog', 'bat', 'swallow', 'hedgehog', 'mole', 'chameleon', 'lizard', 'duck'].includes(c.k)) caza[c.k] = (caza[c.k] ?? 0) + 1;
  for (const e of __sb.world.query('Species', 'Health')) { const k = __sb.world.get(e, 'Species').id; if (!__sb.world.has(e, 'Carcass') && /meerkat|chicken|mouse/.test(k)) caza[k] = (caza[k] ?? 0) + 1; }
  return { dia: +(__sb.clock.tick / 3600).toFixed(1), ...n, caza };
});
console.log(JSON.stringify(await cuenta()));
for (let k = 0; k < +dias * 2; k++) { for (let q = 0; q < 6; q++) await p.evaluate(() => __sb.simulate(300)); console.log(JSON.stringify(await cuenta())); }
for (const [k, o] of Object.entries(await p.evaluate(() => __mu))) console.log(k, JSON.stringify(o));
const a = JSON.stringify(await cuenta()); await p.evaluate(() => __sb.load(__sb.snapshot())); await p.waitForFunction(() => __sb.playing && __sb.grid?.bugs); const b = JSON.stringify(await cuenta());
if (a !== b) { mal++; console.log('AL ABRIR NO ES IGUAL', b); } await p.evaluate(() => __sb.simulate(300));
await nav.close(); srv.close(); console.log(mal ? `${mal} errores` : 'sin errores'); process.exit(mal ? 1 : 0);
