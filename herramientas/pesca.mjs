// Lo que pescan, en la boca y entre las manos (render/mouthful.js), cuadro por cuadro: node herramientas/pesca.mjs [ARCHIVO.png]
// Una fila por caso. Nutria: llevando el pez y comiéndolo, de entero a casi terminado; también rana, cangrejo, ajolote, la cría y el oso.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sal = process.argv[2] ?? '/tmp/pesca.png', { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript' }, srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { if (/vacia/.test(f)) return r.writeHead(200, { 'content-type': 'text/html' }).end('<body>'); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage(), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.goto(`http://127.0.0.1:${srv.address().port}/vacia`);
const url = await pag.evaluate(async () => {
  const v = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], { SPECIES } = await import('/src/data/species.js'); for (const f of ['lion', 'otters']) await import(`/src/data/${f}.js?v=${v}`).catch(() => import(`/src/data/${f}.js`)); const { tickNow } = await import('/src/ai/mind.js'), M = await import('/src/render/beasts.js?v=' + v);
  const S = 4, W = 62, H = 34, N = 10, k0 = SPECIES.otter?.scale ?? 0.54, cv = Object.assign(document.createElement('canvas'), {}), x = cv.getContext('2d');
  const F = [['carry', 'pfish', 10, 0.65], ['carry', 'pfish', 1, 1.2], ['eat', 'pfish', 10, 0.65], ['eat', 'pfish', 1, 1.2], ['eat', 'pfish', 11, 1.1], ['carry', 'frog', 0, 0.5], ['eat', 'crab', 0, 0.7], ['eat', 'axolotl', 0, 0.5], ['kid', 'pfish', 0, 0.7], ['bearCarry', 'pfish', 1, 1], ['bear', 'pfish', 1, 1]];
  cv.width = W * N * S; cv.height = H * F.length * S; x.imageSmoothingEnabled = false; x.fillStyle = '#6fa04c'; x.fillRect(0, 0, cv.width, cv.height);
  F.forEach(([how, k, sp, L], row) => {
    const bear = how.startsWith('bear'), carry = /carry/i.test(how), kid = how === 'kid', meal = { k, sp, L, left: 1 }, job = bear ? { type: 'PawFish', phase: carry ? 'back' : 'eat', t: 0, hitAt: -99, meal } : { type: 'Fish', phase: carry ? 'out' : 'bank', meal }, br = { job, eth: {} }; let px = 0, t = 1000;
    for (let i = -6; i < N; i++) { let img; if (i >= 0) { meal.left = 1 - i / N * 0.95; job.t = i / N * 68; }
      if (kid) { br.job = { type: 'Hold' }; br.hold = { label: 'Come lo que le trajeron', until: tickNow() + 70 * (1 - Math.max(0, i) / N), fare: { k, sp, L, left: 1 } }; }   // la cría come lo que le convidaron
      for (let f = 0; f < 9; f++) { t += 33; if (carry) px += 0.018; img = M.beastBody(500 + row, { species: bear ? 'bear' : 'otter', color: bear ? '#6a4a34' : '#6b4a34', sex: 'F', young: kid, shrink: bear ? SPECIES.bear.scale ?? 1 : kid ? k0 * 0.7 : k0, x: px, y: 0, brain: br, mover: { path: [] }, t, face: 1, fps: 61, alpha: 0 }); }
      if (i >= 0) x.drawImage(img, Math.round(W * i + (bear ? 22 : 24) - img.width / 2) * S, (H * row + H - 3 - img.height) * S, img.width * S, img.height * S); }
  });
  return cv.toDataURL();
});
await writeFile(sal, Buffer.from(url.split(',')[1], 'base64')); console.log(malo.length ? 'ERRORES\n' + malo.join('\n').slice(0, 2000) : `sin errores: ${sal}`); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
