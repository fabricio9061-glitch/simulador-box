// El menú de abajo en los tres tamaños (Normal, Grande y Muy grande), en computadora y en celular parado y acostado: node herramientas/menu-tamanos.mjs [carpeta]
// Abre cada pestaña, la ficha de alguien y las opciones; avisa de botones tapados, fuera de la pantalla o con el texto cortado, y saca una captura de cada cosa. Tarda alrededor de un minuto.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] ?? '/tmp/menu-tamanos'), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(sale, { recursive: true });
const nav = await chromium.launch(), malo = [];
// Lo que se ve mal: mira cada botón que se debería poder tocar.
const mirar = () => {
  const out = [], W = innerWidth, H = innerHeight;
  for (const b of document.querySelectorAll('.toolbar button, .top button, .panel button, .pop button, .menu button')) {
    const r = b.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(b).visibility === 'hidden') continue;
    const n = (b.getAttribute('aria-label') || b.textContent || b.className).trim().slice(0, 24); let c = b.parentElement, box = { l: 0, t: 0, r: W, b: H }, rueda = false;
    for (; c && c !== document.body; c = c.parentElement) { const s = getComputedStyle(c); if (/auto|scroll|hidden/.test(s.overflowX + s.overflowY)) { const q = c.getBoundingClientRect(); if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) rueda = true; box = { l: Math.max(box.l, q.left), t: Math.max(box.t, q.top), r: Math.min(box.r, q.right), b: Math.min(box.b, q.bottom) }; } }
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, dentro = x > box.l && x < box.r && y > box.t && y < box.b;
    if (!dentro) { if (!rueda) out.push(`fuera: ${n}`); continue; }
    const e = document.elementFromPoint(x, y); if (e && !b.contains(e) && !e.contains(b)) out.push(`tapado: ${n} por ${e.className || e.tagName}`);
    if (!rueda && (r.left < -1 || r.right > W + 1)) out.push(`se sale: ${n}`);
    for (const s of b.querySelectorAll('span, b')) if (s.scrollWidth > s.clientWidth + 1 && s.clientWidth > 0 && getComputedStyle(s).overflow === 'hidden') out.push(`cortado: ${s.textContent.trim().slice(0, 24)}`);
  }
  const tip = document.querySelector('.tip')?.getBoundingClientRect(); if (tip?.width && +getComputedStyle(document.querySelector('.tip')).opacity > 0) for (const b of document.querySelectorAll('.dk')) { const r = b.getBoundingClientRect(); if (r.width && r.left < tip.right && r.right > tip.left && r.top < tip.bottom && r.bottom > tip.top) out.push(`el cartel, tapado por ${b.dataset.c}`); }
  return [...new Set(out)];
};
await Promise.all([['pc', { viewport: { width: 1280, height: 720 } }], ['pc-ancha', { viewport: { width: 1500, height: 800 } }], ['parado', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['acostado', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]].map(async ([donde, o]) => {
  const pag = await nav.newPage({ ...o, deviceScaleFactor: 1, locale: 'es' }); pag.on('pageerror', e => malo.push(`${donde}: ${e.stack}`)); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
  await pag.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 2026 } } }; });
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`, { timeout: 90000 }); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 }); await pag.evaluate(() => { __sb.clock.speed = 0; });
  for (const ui of [100, 115, 130]) {
    await pag.evaluate(ui => { document.documentElement.style.setProperty('--ui', ui / 100); document.documentElement.dataset.ui = ui; }, ui); const ver = async n => { await pag.waitForTimeout(350); const L = await pag.evaluate(mirar); if (L.length) malo.push(`${donde} ${ui} ${n}: ${L.slice(0, 5).join(', ')}${L.length > 5 ? ` y ${L.length - 5} más` : ''}`); await pag.screenshot({ path: path.join(sale, `${donde}-${ui}-${n}.png`) }); };
    for (const c of ['terrain', 'build', 'life', 'civ', 'god', 'view']) { const b = pag.locator(`.dk[data-c="${c}"]`); if (!await b.count()) continue; await b.evaluate(b => b.click()); await ver(c); if (await b.getAttribute('aria-selected') === 'true' || await pag.locator('#drawer:not([hidden])').count()) await b.evaluate(b => b.click()); }
    await pag.evaluate(() => { const w = __sb.world, e = [...w.query('Species')].find(e => w.get(e, 'Species').id === 'cow'), p = w.get(e, 'Position'), s = document.querySelector('.stage'), c = __sb.cam; c.z = 4; c.x = s.clientWidth / 2 - p.x * 24; c.y = s.clientHeight / 2 - p.y * 24; __sb.select(e); }); await ver('ficha'); await pag.evaluate(() => __sb.select(null));
  }
}));
await nav.close(); srv.close(); console.log(malo.length ? `Para mirar (${malo.length}):\n` + [...new Set(malo)].join('\n') : 'Todo bien');
