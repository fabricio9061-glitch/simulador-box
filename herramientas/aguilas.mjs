// Las águilas y sus pichones: fotos de cerca del nido y de las fichas, y cómo les va.   node herramientas/aguilas.mjs [semilla] [días] [carpeta]
// JOVEN=1: también el que ya vuela. CEL=1: con pantalla de celular. CRIAS=owl,duck,… : además, la ficha de una cría de cada una.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '0', dir = '/tmp/aguilas'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), malo = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage(process.env.CEL ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-UY' } : { viewport: { width: 1280, height: 800 }, locale: 'es-UY' }); p.on('pageerror', e => malo.push(e.stack || String(e)));
await p.addInitScript(s => { localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log(await p.evaluate(async () => {
  const S = __sb, g = S.grid, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; S.clock.speed = 0;
  S.simulate((11 * 150 - S.clock.tick % 3600 + 3600) % 3600);
  let A = g.critters.filter(c => c.k === 'eagle' && !c.gone && !c.young); window.BASE = A.length;
  const { INCUBATE } = await import('/src/world/brood.js').catch(() => ({ INCUBATE: 7200 }));
  const f = A.find(c => c.sex === 'F' && c.mate) ?? A.find(c => c.sex === 'F'); if (!f) return 'sin águilas';
  f.vf = 0.9; f.eggs = { n: 2, at: S.clock.tick - INCUBATE, home: f.home }; window.F = f;
  for (let i = 0; i < 4000 && !g.critters.some(c => c.k === 'eagle' && c.young); i += 100) S.simulate(100);
  S.simulate(1500); window.K = g.critters.filter(c => c.k === 'eagle' && c.young && !c.gone);
  return JSON.stringify({ grandes: A.length, pichones: K.map(c => [c.s, c.nest, c.x.toFixed(1), c.y.toFixed(1), c.z.toFixed(1), (c.vf ?? 1).toFixed(2)]) });
}));
const foto = async (n, z) => { await p.evaluate(z => { const c = __sb.cam, s = document.querySelector('.stage'), k = K[0]; __sb.select(null); c.z = z; c.x = s.clientWidth / 2 - k.x * 6 * z; c.y = s.clientHeight / 2 - (k.y - k.z) * 6 * z; __sb.draw(); }, z); await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, n + '.png') }); };
const ficha = async (n, que) => { const ok = await p.evaluate(q => { const c = q === 'grande' ? F : q === 'pichon' ? K[0] : [...__sb.grid.critters, ...__sb.grid.bugs].find(c => c.k === q && !c.gone && !c.young && !c.sit); if (!c) return false; if (q !== 'grande' && q !== 'pichon') { c.young = true; c.sz &&= 0.5; if (/^(owl|vulture|heron|parrot|toucan)$/.test(q)) { c.nest = true; c.home ??= F.home; } if (q === 'swallow') { c.inNest = true; c.s = 'roost'; } } __sb.select(null, { k: __sb.grid.bugs.includes(c) ? 'bug' : 'critter', o: c }); __sb.ficha(); return true; }, que); if (!ok) return console.log('no hay', que); await p.waitForTimeout(250); await p.locator('#panel').screenshot({ path: path.join(dir, n + '.png') }); };
if (await p.evaluate(() => window.K?.length)) { await foto('nido', 14); await foto('nido-lejos', 8); await ficha('ficha-pichon', 'pichon'); }
await ficha('ficha-grande', 'grande'); for (const k of process.env.CRIAS?.split(',') ?? []) await ficha('cria-' + k, k);
if (process.env.JOVEN) { await p.evaluate(() => { const o = K[0]; o.nest = false; o.egg = null; o.s = 'nest'; }); await ficha('joven', 'pichon'); await foto('joven-posada', 14); await p.evaluate(() => { const o = K[0]; o.s = 'soar'; o.z = 3; o.cx = o.x; o.cy = o.y; o.t = 999; __sb.grid.weather = 'clear'; __sb.simulate(4); }); await foto('joven-volando', 14); }
for (let d = 0; d < +dias * 12; d++) console.log(((d + 1) / 12).toFixed(2), await p.evaluate(() => {
  const S = __sb, g = S.grid, N = {}, L = window.LAST ??= new Map(), raro = [];
  for (let i = 0; i < 300; i++) { S.simulate(1); for (const c of g.critters) if (c.k === 'eagle' && !c.gone) { const k = (c.young ? 'cría ' : '') + c.s; N[k] = (N[k] ?? 0) + 1; const l = L.get(c), v = l ? Math.hypot(c.x - l[0], c.y - l[1], c.z - l[2]) : 0; if (v > 0.6) raro.push(`salto ${v.toFixed(1)} ${l[3]}→${c.s}`); L.set(c, [c.x, c.y, c.z, c.s]); } }
  return `h${(S.clock.tick % 3600 / 150).toFixed(0)} ${JSON.stringify(N)} ${g.critters.filter(c => c.k === 'eagle' && !c.gone).map(c => `${c.sex}${c.young ? c.nest ? 'p' : 'j' : ''}:${(c.vf ?? 1).toFixed(2)}`).join(' ')} ${[...new Set(raro)].slice(0, 6).join('; ')}`;
}));
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
