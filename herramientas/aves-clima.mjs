// Cómo se le nota el frío y el calor a cada ave: node herramientas/aves-clima.mjs ARCHIVO.png
// Una fila por ave y postura; las columnas, de helada (cal -1) a ahogada de calor (cal 1), dos momentos de cada una.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sal = process.argv[2] ?? '/tmp/aves-clima.png', { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 400, height: 300 } }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(() => { window.claude = { hot: { data: { seed: 2026 } } }; }); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const url = await pag.evaluate(async () => {
  const V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { critterRig } = await import('/src/render/critter-rig.js' + V); __sb.clock.speed = 0;
  const FILAS = [['duck', { sex: 'M', s: 'swim' }], ['duck', { sex: 'F', s: 'stand', land: true }], ['heron', { s: 'stand' }], ['heron', { s: 'roost', z: 1 }], ['eagle', { s: 'nest', z: 1 }], ['vulture', { s: 'nest', z: 1 }], ['owl', { s: 'roost', z: 1 }], ['owl', { s: 'perch', z: 1 }], ['swallow', { s: 'roost', z: 1 }], ['parrot', { s: 'perch', z: 1 }], ['toucan', { s: 'perch', z: 1 }], ['penguin', { s: 'stand', sex: 'F' }], ['penguin', { s: 'nest', young: true }]];
  const CAL = [-1, -0.4, 0, 0.4, 1], E = 4, CW = 36 * E, CH = 34 * E, cv = Object.assign(document.createElement('canvas'), { width: CW * CAL.length * 2, height: CH * FILAS.length }), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#6f9a5a'; x.fillRect(0, 0, cv.width, cv.height);
  FILAS.forEach(([k, o], f) => CAL.forEach((cal, j) => {
    const c = { k, x: 5, y: 5, z: 0, face: 1, sz: 1, vf: 0.9, ph: 0.3, sex: 'M', cal, ...o }; let r;
    for (let i = 0; i < 180; i++) { r = critterRig(c, 5, 5, c.z, 1000 + i * 40, { fps: 60, tick: 0 }); if (i === 100 || i === 179) { const n = j * 2 + (i === 179 ? 1 : 0); x.drawImage(r.img, n * CW + (16 - r.ax) * E, f * CH + (28 - r.ay) * E, r.img.width * E, r.img.height * E); } }
  }));
  return cv.toDataURL();
});
await writeFile(sal, Buffer.from(url.split(',')[1], 'base64')); console.log(malo.length ? 'ERRORES\n' + malo.join('\n').slice(0, 2000) : `sin errores: ${sal}`); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
