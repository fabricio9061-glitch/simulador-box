// La nutria marina dándose vuelta, cuadro por cuadro: node herramientas/nutria-gira.mjs ARCHIVO.png
// Una fila por rumbo (para dónde va a nadar); de izquierda a derecha, de panza arriba a panza abajo. La última fila, la vuelta.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sal = process.argv[2] ?? '/tmp/nutria-gira.png', { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 400, height: 300 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(() => { window.claude = { hot: { data: { seed: 2026 } } }; }); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const url = await pag.evaluate(async () => {
  const V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { drawSeaOtter } = await import('/src/render/sea-otter-body.js' + V), g = __sb.grid; __sb.clock.speed = 0;
  const F = [[1, 1, 0], [-1, -1, 0], [1, 0.6, 0.8], [-1, -0.5, -0.85], [1, -1, 0.3], [1, 0.8, 0.6, 1]], N = 9, C = 150, cv = Object.assign(document.createElement('canvas'), { width: C * N, height: 110 * F.length }), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2f6fa8'; x.fillRect(0, 0, cv.width, cv.height);
  F.forEach(([face, dx, dy, vuelta], f) => {
    const c = { k: 'seaotter', x: 5, y: 5, z: 0, rx: 5, ry: 5, rz: 0, face, sz: 1, vf: 0.9, ph: 0.3, sex: 'M', s: vuelta ? 'swim' : 'float', prone: true, tx: 5 + dx * 8, ty: 5 + dy * 8 }, RIG = { fps: 1000, tick: 0, zoom: 1 }, S = 3, junk = document.createElement('canvas').getContext('2d');
    const paint = (ctx, X, ms) => drawSeaOtter(ctx, c, g, X, f * 110 + 62, f * 110 + 62, S, 32 * S, ms, RIG, false); let ms = 1000;
    for (; ms < 1800; ms += 40) { c.x += dx * 0.01; c.y += dy * 0.01; c.rx = c.x; c.ry = c.y; paint(junk, 0, ms); }
    c.s = vuelta ? 'float' : 'swim';
    for (let i = 0; i < N; i++) { for (let q = 0; q < 3; q++) { ms += 30; if (!vuelta) { c.x += dx * 0.01; c.y += dy * 0.01; c.rx = c.x; c.ry = c.y; } paint(q === 2 ? x : junk, C * i + C / 2, ms); } }
  });
  return cv.toDataURL();
});
await writeFile(sal, Buffer.from(url.split(',')[1], 'base64')); console.log(malo.length ? 'ERRORES\n' + malo.join('\n').slice(0, 2000) : `sin errores: ${sal}`); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
