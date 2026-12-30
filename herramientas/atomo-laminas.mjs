// Láminas del atomosaurio: cada postura, caminando, corriendo y nadando, junto a una persona. node herramientas/atomo-laminas.mjs [carpeta]
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/atomo', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { if (/vacia/.test(f)) return r.writeHead(200, { 'content-type': 'text/html' }).end('<body>'); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage(), malo = []; pag.on('pageerror', e => malo.push(e.stack ?? String(e)));
await pag.goto(`http://127.0.0.1:${srv.address().port}/vacia`);
const hoja = await pag.evaluate(async () => {
  const v = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], I = p => import(`${p}?v=${v}`);
  await I('/src/data/atomo.js'); const { SPECIES } = await import('/src/data/species.js'), M = await I('/src/render/beasts.js'), mind = await import('/src/ai/mind.js'), K = SPECIES.atomo.scale;
  const Q = [['quieto', null], ['camina 1', 'walk', 40], ['camina 2', 'walk', 47], ['corre 1', 'run', 40], ['corre 2', 'run', 44], ['ruge', { type: 'AtomRoar', act: 'roar' }], ['junta', { type: 'AtomBlast', act: 'charge', glow: 0.7 }], ['larga', { type: 'AtomBlast', act: 'blow', beam: { t: 5, n: 30 }, pitch: 0.4 }], ['al cielo', { type: 'AtomBlast', act: 'sky', beam: { t: 5, n: 30 } }],
    ['envión', { type: 'Savage', near: true, hitAt: -99, next: mind.tickNow() + 4 }], ['muerde', { type: 'Savage', near: true, hitAt: mind.tickNow() - 1 }], ['al sol', { type: 'AtomSun' }], ['duerme', 'sleep'], ['bebe', { type: 'Drink' }], ['come', { type: 'Eat' }], ['nada 1', 'swim', 40], ['nada 2', 'swim', 46], ['ruge en el agua', { type: 'AtomRoar', act: 'roar' }, 0, true], ['muta', { type: 'Morph', act: 'writhe' }], ['nada (hembra)', 'swim', 52]];
  const W = 460, H = 215, c = document.createElement('canvas'); c.width = W * 4; c.height = H * Math.ceil(Q.length / 4); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.font = '14px sans-serif';
  Q.forEach(([n, j, f, wet], i) => {
    const X = (i % 4) * W, Y = Math.floor(i / 4) * H, sw = j === 'swim' || wet, brain = { job: j && typeof j === 'object' ? j : null, asleep: j === 'sleep', eth: { charge: 0.2 }, mem: {} }, mover = { path: j === 'walk' || j === 'run' || j === 'swim' ? [[1, 1]] : [], run: j === 'run' }; let img; f ??= 0; if (!f) f = 60;
    for (let q = 0; q < f + 40; q++) { const v = j === 'walk' ? 0.5 / 30 : j === 'run' ? 1.9 / 30 : j === 'swim' ? 0.6 / 30 : 0; img = M.beastBody(5000 + i, { species: 'atomo', color: ['#8d6f4a', '#84806f', '#74834a'][i % 3], sex: i % 2 ? 'F' : 'M', shrink: K, x: q * v, y: 0, run: j === 'run', wet: sw, brain, mover, t: q * 1000 / 30, face: 1, fps: 60 }); }
    x.fillStyle = sw ? '#2a5f86' : '#6fa04c'; x.fillRect(X, Y, W - 2, H - 2); const cut = sw ? M.swimCut('atomo', K) : 0, gy = Y + H - 12, top = gy - cut;
    const ox = X + W / 2 - Math.round(img.width / 2) + 10, oy = gy - img.height + 1; if (sw) { x.save(); x.beginPath(); x.rect(X, Y, W, H - cut - 12); x.clip(); x.drawImage(img, ox, oy); x.restore(); x.globalAlpha = 0.3; x.save(); x.beginPath(); x.rect(X, top, W, cut); x.clip(); x.drawImage(img, ox, oy); x.restore(); x.globalAlpha = 1; } else { x.drawImage(img, ox, oy); x.fillStyle = '#e8c8a0'; x.fillRect(X + W - 40, gy - 21, 7, 21); }
    x.fillStyle = '#fff'; x.fillText(n, X + 8, Y + 18);
  });
  return c.toDataURL();
});
await writeFile(`${salida}/posturas.png`, Buffer.from(hoja.split(',')[1], 'base64')); console.log(malo.join('\n') || `${salida}/posturas.png`); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
