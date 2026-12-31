// Las fichas de los edificios (ui/card.js, «things»): levanta uno de cada uno, con gente adentro y cosas guardadas, abre la ficha y cada una de sus hojas,
// y avisa de lo que no entra o no abre.   node herramientas/fichas-cosas.mjs [carpeta] [semilla] [cel]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [sale = '/tmp/cosas', semilla = '11', cel] = process.argv.slice(2), malo = [];
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage(cel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'es-UY' } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: 'es-UY' });
p.on('pageerror', e => malo.push(e.stack));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.panelOpen', '1'); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`, { timeout: 60000 }); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
const lista = await p.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, H = g.h, w = new Proxy(S.world, { get: (t, k) => (k === 'real' ? S.world : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }); V = (await (await fetch('/index.html')).text()).match(/main\.js(\?v=\d+)/)[1]; S.clock.speed = 0;
  const de = n => import('/src/' + n + V), libre = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!g.passable(x + i, y + j)) return false; return true; };
  let at = null, bd = 1e9; for (let y = 9; y < H - 9; y++) for (let x = 9; x < W - 9; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (d < bd && libre(x, y)) { bd = d; at = [x, y]; } }
  for (let i = 0; i < 9; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0)); S.simulate(700);
  const v = S.village, B = await de('world/build.js'), R = await de('world/raise-works.js'), HO = await de('world/housing.js'), L = []; for (let y = v.center[1] - 34; y <= v.center[1] + 34; y++) for (let x = v.center[0] - 34; x <= v.center[0] + 34; x++) if (g.inside(x, y)) L.push([Math.hypot(x - v.center[0], y - v.center[1]), x, y]); L.sort((a, b) => a[0] - b[0]);
  const lejos = (x, y) => [...S.world.query('Structure', 'Position')].every(e => { const q = S.world.get(e, 'Position'); return Math.abs(q.x - x) > 7 || Math.abs(q.y - y) > 7; }), falta = [];
  for (const k of ['HUT', 'HUT', 'MILL', 'SMITHY', 'HEALER', 'TAVERN', 'PRESS', 'BARRACKS', 'GRANARY', 'APIARY', 'LOOKOUT', 'RACK', 'MARKET', 'PLAZA']) { const q = L.find(([, x, y]) => lejos(x, y) && HO.canHut(g, x, y) && R.lineFits(g, y * W + x, B.BUILD[k]) && B.placePlan(g, x, y, B.BUILD[k], v.id ?? 0)); if (q) R.buildNow(w, g, v, q[2] * W + q[1], S.clock.tick); else falta.push(k); }
  S.simulate(1500); const X = { falta }; for (const e of S.world.query('Structure', 'Position')) { const s = S.world.get(e, 'Structure'); X[s.kind + (s.owners?.length ? '-con-gente' : '')] ??= e; } return X;
});
if (lista.falta.length) console.log('no entraron:', lista.falta.join(', ')); delete lista.falta;
const mira = async n => { await p.waitForTimeout(90); const r = await p.evaluate(() => { const P = document.getElementById('panel'); if (P.hidden) return ['no se abre']; const o = []; if (P.scrollWidth > P.clientWidth + 1) o.push('se sale a lo ancho'); for (const b of P.querySelectorAll('.cdoors button,.plate h2')) if (b.scrollWidth > b.clientWidth + 1) o.push('no entra: ' + b.textContent); for (const i of P.querySelectorAll('img')) if (!i.complete || !i.naturalWidth) o.push('sin dibujo'); return o; }); malo.push(...r.map(t => `${n}: ${t}`)); if (!r.includes('no se abre')) await p.locator('#panel').screenshot({ path: path.join(sale, `${n}.png`) }); };
const toca = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 9, clientY: r.y + 9 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); return true; }, s);
for (const [n, e] of Object.entries(lista)) {
  await p.evaluate(e => { __sb.select(e); __sb.ficha(); }, e); await mira(n); const K = await p.evaluate(() => [...document.querySelectorAll('#panel .cdoors [data-tab]')].map(b => b.dataset.tab)); console.log(n, K.join(' '));
  for (const k of K) { await toca(`#panel .cdoors [data-tab="${k}"]`); await mira(`${n}-${k}`); if (!await p.locator('#panel .csheet').count()) malo.push(`${n}: no abre ${k}`); else { await toca('#panel .cback'); await p.waitForTimeout(40); if (await p.locator('#panel .csheet').count()) malo.push(`${n}: no vuelve de ${k}`); } }
}
await nav.close(); srv.close(); console.log(malo.length ? 'PARA MIRAR:\n' + malo.join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
