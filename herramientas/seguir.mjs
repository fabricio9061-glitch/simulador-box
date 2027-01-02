// Tocar a una criatura abre su ficha, y la cámara la sigue solo si se pide (botón de la ficha, G o «Seguir de cerca» en Ver).
// El botón va dorado solo mientras la sigue, y el mapa no queda pegado al mouse aunque se pierda el aviso de que se soltó.   node herramientas/seguir.mjs [carpeta del juego]
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es-UY' }); let bad = 0; p.setDefaultTimeout(8000);
p.on('pageerror', e => { bad++; console.log('ERROR', e.stack); });
await p.addInitScript(() => { localStorage.setItem('simuladorbox.opciones', JSON.stringify({ follow: false, lang: 'es' })); localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 11 } } }; });
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 25000 });
await p.evaluate(() => { __sb.clock.speed = 0; });
// toca al enésimo animal: lo pone a la derecha, lejos de la ficha, y hace clic encima
const touch = async n => {
  const at = await p.evaluate(n => { const S = __sb, W = S.world, L = [...W.query('Species', 'Health', 'Position')].filter(e => !W.has(e, 'Carcass') && ['deer', 'sheep', 'cow'].includes(W.get(e, 'Species').id)), c = S.cam; c.z = 4;
    for (const e of L.slice(n * 3)) { const q = W.get(e, 'Position'), u = 6 * 4; c.x = 850 - q.x * u; c.y = 400 - q.y * u;
      for (let dy = -30; dy < 20; dy += 6) { const t = S.pick(850, 400 + dy); if (t?.e === e && !t.k) return [850, 400 + dy, e]; } } return null; }, n);
  if (!at) throw Error('no encontró a quién tocar'); await p.waitForTimeout(300); await p.mouse.click(at[0], at[1]); await p.waitForTimeout(400); return at[2];
};
const on = () => p.evaluate(() => document.querySelector('#panel [data-chase]')?.getAttribute('aria-pressed') ?? 'sin ficha');
const is = async (what, want) => { const v = await on(); if (v !== want) bad++; console.log(v === want ? 'bien' : 'MAL ', what, v); };
const gold = async (what, want) => { const c = await p.evaluate(() => getComputedStyle(document.querySelector('#panel [data-chase]')).color === getComputedStyle(document.querySelector('#panel [data-close]')).color ? 'apagado' : 'dorado'); if (c !== want) bad++; console.log(c === want ? 'bien' : 'MAL ', what, c); };
const shift = async () => { const at = () => p.evaluate(() => [__sb.cam.x, __sb.cam.y]), a = await at(); await p.mouse.move(700, 560, { steps: 4 }); await p.mouse.move(1000, 620, { steps: 4 }); const b = await at(); return Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])); };
const still = async what => { const d = await shift(); if (d > 2) bad++; console.log(d > 2 ? 'MAL ' : 'bien', what, d); };
await touch(0); await is('tocar a uno: no lo sigue', 'false'); await gold('y su botón', 'apagado'); await still('mover el mouse sin apretar no mueve el mapa');
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO.replace('.png', '-no.png') });
await p.click('#panel [data-chase]'); await p.mouse.move(900, 600); await is('su botón: lo sigue', 'true'); await gold('y su botón', 'dorado');
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO.replace('.png', '-si.png') });
await touch(1); await is('tocar a otro mientras sigue al primero: a este no', 'false');
await p.click('#panel [data-step="1"]'); await p.waitForTimeout(300); await is('la flecha de la ficha: tampoco', 'false');
await p.evaluate(() => addEventListener('pointerup', e => e.stopImmediatePropagation(), { capture: true, once: true }));
await p.mouse.move(900, 600); await p.mouse.down(); await p.mouse.up(); await still('se perdió el aviso de que se soltó el mouse: el mapa no queda pegado');
await p.mouse.move(900, 600); await p.mouse.down(); const d = await shift(); await p.mouse.up(); if (d < 20) bad++; console.log(d < 20 ? 'MAL ' : 'bien', 'arrastrar sigue moviendo el mapa', d);
await p.click('.dk[data-c="view"]'); await p.click('[data-v="follow"]'); await p.click('.dk[data-c="view"]'); await touch(2); await is('«Seguir de cerca» de Ver, prendido: sigue al que se toca', 'true');
await nav.close(); srv.close(); console.log(bad ? `${bad} mal` : 'todo bien'); process.exit(bad ? 1 : 0);
