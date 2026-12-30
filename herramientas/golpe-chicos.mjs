// Cómo acusa un golpe cada criatura chica, en el juego de verdad: node herramientas/golpe-chicos.mjs [carpeta] [semilla]   QUE=owl,crab: solo esas · TICKS=1800: a qué hora · ESTADO=up: espera a que uno esté así (el topo asomado) · ZOOM=6
// QUE=kraken o QUE=camazotz: antes muta a un pulpo o a un murciélago · QUE=axolotl: antes suelta uno, porque solo salen del menú
// Busca una de cada especie en la isla, le acerca la cámara, le anota un golpe (de adelante, de alguien parecido; de atrás, de un lobo) y guarda la tira de cuadros. No le hace daño.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [salida, semilla] = [process.argv[2] ?? '/tmp/chicos', +(process.argv[3] ?? 2026)], { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 560, height: 400 }, deviceScaleFactor: 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; localStorage.setItem('simuladorbox.shaders', '0'); const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); window.__fake = null; performance.now = () => window.__fake ?? pn(); window.requestAnimationFrame = f => (window.__fake != null ? 0 : raf(f)); }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
const kinds = await pag.evaluate(async ({ T0, que, estado }) => { const S = __sb; S.clock.speed = 0; window.__fake = performance.now(); S.simulate(+T0); window.F = await import('/src/world/felt.js'); if (que.includes('axolotl')) { const v = S.grid.critters.find(c => ['fish', 'trout', 'catfish', 'tadpole'].includes(c.k) && !c.gone); (await import(performance.getEntriesByType('resource').find(r => r.name.includes('/world/axolotls.js'))?.name ?? '/src/world/axolotls.js')).releaseAxolotl(S.grid, v?.x ?? 64, v?.y ?? 64, Math.random, S.clock.tick); S.simulate(30); } for (const [m, k] of [['kraken', 'octopus'], ['camazotz', 'bat']]) if (que.includes(m)) { const o = S.grid.critters.find(c => c.k === k && !c.gone && !c.young && c.mi); if (o) { S.mutate(o); S.simulate(260); } }
  if (estado) for (let i = 0; i < 6000 && !S.grid.critters.some(c => que.includes(c.k) && c.s === estado && !c.gone); i++) S.simulate(1);
  return [...new Set(S.grid.critters.filter(c => !c.gone).map(c => c.k))]; }, { T0: process.env.TICKS ?? 600, que: process.env.QUE?.split(',') ?? [], estado: process.env.ESTADO });
const que = process.env.QUE?.split(',') ?? ['monkey', 'turtle', 'tortoise', 'hedgehog', 'crab', 'scorpion', 'lizard', 'chameleon', 'frog', 'mole', 'penguin', 'octopus', 'seaotter', 'duck', 'heron', 'owl', 'eagle', 'vulture', 'parrot', 'toucan', 'sloth', 'swallow', 'bat'];
for (const k of que) {
  if (!kinds.includes(k)) { console.log('no hay', k); continue; }
  const img = await pag.evaluate(async ({ k, estado, zoom }) => {
    const S = __sb, g = S.grid, w = S.world, wolf = [...w.query('Species', 'Position')].find(e => w.get(e, 'Species').id === 'wolf'), cv = document.createElement('canvas'); cv.width = 9 * 130; cv.height = 2 * 130; const x = cv.getContext('2d'), cam = S.cam;
    for (const row of [0, 1]) {
      const L = g.critters.filter(c => c.k === k && !c.gone && !c.dead && !c.young && !c.away && !['den', 'hole', 'hib', 'under', 'pup', 'nest', 'roost', 'shell', 'curl'].includes(c.s)), c = (estado && g.critters.find(c => c.k === k && c.s === estado && !c.gone)) ?? L[row % L.length] ?? g.critters.find(c => c.k === k && !c.gone); if (!c) return null;
      S.clock.speed = 1; let u0 = null;
      for (let i = 0, n = 0; i < 42 && n < 9; i++) {
        cam.z = zoom; cam.x = 280 - (c.rx ?? c.x) * 6 * cam.z; cam.y = 215 - ((c.ry ?? c.y) - (c.z ?? 0)) * 6 * cam.z; __fake += 1000 / 30; const m = S.clock.advance(1000 / 30); if (m) S.simulate(m);
        if (i === 10) { F.felt(c, row ? wolf : null, { x: c.x + (row ? -1 : 1) * (c.face ?? 1), y: c.y }, S.clock.tick); u0 = i; }
        S.draw(); if (i < 9 || (i - 9) % 3) continue;
        for (const q of document.querySelectorAll('canvas')) if (q.offsetWidth > 400 && q.offsetHeight > 300) x.drawImage(q, (q.width - 130 * q.width / 560) / 2, (q.height - 130 * q.height / 400) / 2, 130 * q.width / 560, 130 * q.height / 400, n * 130, row * 130, 130, 130); n++;
      }
      S.clock.speed = 0; x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${k} ${c.s} z${(c.z ?? 0).toFixed(1)}`, 4, row * 130 + 12);
    }
    return cv.toDataURL();
  }, { k, estado: process.env.ESTADO, zoom: +(process.env.ZOOM ?? 16) });
  if (img) await writeFile(`${salida}/${k}.png`, Buffer.from(img.split(',')[1], 'base64'));
}
console.log(malo.length ? ['ERRORES', ...new Set(malo)].slice(0, 6) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
