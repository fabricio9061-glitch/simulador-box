// El inventario de cada casa (ui/goods-card.js) con casas de todas las razas: que esté, que abra, que no diga nada roto y que no se salga.
//   node herramientas/casas-inventario.mjs [carpeta] [semilla] [medios días=3] [human:12,orc:8,elf:8,dwarf:8,alien:8,neander:8]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [sale = '/tmp/casas', semilla = '777', medios = '3', grupos = 'human:12,orc:8,elf:8,dwarf:8,alien:8,neander:8'] = process.argv.slice(2), malo = new Set();
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => malo.add(String(e.stack ?? e).slice(0, 400)));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(gs => {
  const S = __sb, g = S.grid, c = [], out = []; S.clock.speed = 0;
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b)) n++; if (n > 130) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); for (const min of [40, 28, 20, 14]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
  out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); });
}, grupos.split(','));
for (let i = 0; i < +medios * 18; i++) await p.evaluate(() => __sb.simulate(100));
const toca = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 12, clientY: r.y + r.height / 2 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); if (b.isConnected) { b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); } return true; }, s);
const L = await p.evaluate(() => { const w = __sb.world, out = {}; for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (!['hut', 'igloo'].includes(s.kind) || s.loose || !s.owners) continue; const k = s.folk ?? (s.alien ? 'alien' : s.igloo || s.kind === 'igloo' ? 'igloo' : 'human'); (out[k] ??= []).push([e, s.owners.length]); } for (const k in out) out[k].sort((a, b) => b[1] - a[1]); return out; });
for (const [raza, casas] of Object.entries(L)) for (const [i, [h, n]] of casas.slice(0, 3).entries()) {
  for (const [w, al] of i ? [[1280, 800]] : [[1280, 800], [390, 844], [844, 390]]) {
    await p.setViewportSize({ width: w, height: al }); await p.evaluate(h => { __sb.select(null); __sb.select(h); }, h); const donde = `${raza} ${w}x${al}`;
    await p.waitForTimeout(250); await toca('#panel .cback'); if (!await p.waitForFunction(() => /Inventario/.test(document.getElementById('panel').innerText), null, { timeout: 4000, polling: 100 }).catch(() => 0)) { malo.add(`${donde}: sin inventario`); continue; }
    if (!i) await p.screenshot({ path: path.join(sale, `${raza}-${w}-ficha.png`) }); await toca('#panel [data-tab=inventario]'); await p.waitForTimeout(80); const t = await p.locator('#panel').innerText();   // con pocas secciones va abierto en la portada, sin botón
    if (!/En la casa/.test(t)) malo.add(`${donde}: no abre`); if (/undefined|NaN|null|\[object/.test(t)) malo.add(`${donde}: dice algo roto`); if (n && !/Lo que lleva cada uno/.test(t)) malo.add(`${donde}: no dice qué lleva cada uno`);
    if (await p.evaluate(() => { const e = document.getElementById('panel'); return e.scrollWidth > e.clientWidth + 1; })) malo.add(`${donde}: se sale`); if (!i) await p.screenshot({ path: path.join(sale, `${raza}-${w}.png`) });
  }
}
await nav.close(); srv.close(); console.log('Casas:', Object.entries(L).map(([k, q]) => `${k} ${q.length}`).join(', ')); console.log(malo.size ? 'Para mirar:\n' + [...malo].join('\n') : 'Todo bien'); process.exit(malo.size ? 1 : 0);
