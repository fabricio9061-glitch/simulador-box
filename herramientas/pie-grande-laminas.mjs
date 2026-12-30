// Las posturas de Pie Grande, en una lámina: node herramientas/pie-grande-laminas.mjs [carpeta]. Al lado, una persona para comparar el tamaño.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), salida = process.argv[2] ?? '/tmp/pie-grande', { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); try { if (/vacia/.test(f)) return r.writeHead(200, { 'content-type': 'text/html' }).end('<body>'); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage(), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && malo.push(m.text()));
await pag.goto(`http://127.0.0.1:${srv.address().port}/vacia`);
const hojas = await pag.evaluate(async () => {
  const v = (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], I = p => import(`${p}?v=${v}`);
  const { SPECIES } = await import('/src/data/species.js'); await I('/src/data/bigfoot.js');
  const M = await I('/src/render/beasts.js'), H = await I('/src/render/rig-human.js'), D = await I('/src/render/dead.js'), mind = await import('/src/ai/mind.js'), N = mind.tickNow();
  const j = (type, o = {}) => ({ job: { type, ...o }, eth: {} }), go = { path: [[0, 0]] }, no = { path: [] };
  const C = [['parado', j('Loaf2'), no], ...[0, 6, 12, 18].map(k => ['camina ' + k, j('x'), go, { v: 1.35, n: 40 + k }]), ...[0, 5, 10].map(k => ['corre ' + k, j('Flee'), { ...go, run: true }, { v: 3.6, n: 40 + k, run: true }]), ['al acecho', j('BfWatch'), go, { v: 0.8 }], ['asomado', j('BfWatch'), no], ['escondido', j('BfHide', { low: true }), no],
    ['golpea 1', j('BfKnock', { at0: N - 10 }), no], ['golpea 2', j('BfKnock', { at0: N - 13 }), no], ['tira 1', j('BfThrow', { letGo: N + 4 }), no], ['tira 2', j('BfThrow', { letGo: N - 1 }), no], ['aúlla', j('BfHowl', { up: true }), no], ['junta', j('BfForage'), no], ['come', j('BfForage', { sat: true }), no, { n: 58 }], ['pesca', j('BfFish'), no], ['come pescado', j('BfFish', { sat: true, food: 'fish' }), no],
    ['descansa', j('BfRest'), no], ['duerme', { asleep: true, eth: {} }, no], ['toma agua', j('Drink'), no], ['se planta', j('Threaten', { t: 5 }), no], ['pega antes', j('Charge', { next: N + 4, hitAt: -99 }), no], ['pega', j('Charge', { hitAt: N, next: 1e9 }), no], ['en guardia', j('Charge', { hitAt: -99, next: 1e9 }), no],
    ['zombie', { mad: { z: 1 }, job: { type: 'Zombie' }, eth: {} }, no], ['zombie anda', { mad: { z: 1 }, job: { type: 'Zombie' }, eth: {} }, go, { v: 1 }], ['zombie muerde', { mad: { z: 1, foe: 3 }, job: { type: 'Zombie', hitAt: N, next: 1e9, foe: 3 }, eth: {} }, no]];
  const cw = 64, ch = 58, per = 8, c = document.createElement('canvas'), x = c.getContext('2d'), tot = C.length + 5; c.width = cw * per; c.height = ch * Math.ceil(tot / per); x.fillStyle = '#6fa04c'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; x.font = '7px sans-serif';
  const put = (i, img, n, dy = 1) => { const ox = (i % per) * cw + 30, oy = Math.floor(i / per) * ch + 48; x.fillStyle = '#5f8f40'; x.fillRect(ox - 26, oy, 54, 1); x.drawImage(img, Math.round(ox - img.width / 2), oy - img.height + dy); x.fillStyle = '#fff'; x.fillText(n, ox - 26, oy + 8); };
  put(0, H.humanFrame({ color: '#a05a3a', skin: '#e0a880', hair: '#4a3020' }, 'M', { dir: 'side' }), 'persona', 3);
  C.forEach(([n, brain, mover, o = {}], i) => { let img; for (let f = 0; f < (o.n ?? 50); f++) img = M.beastBody(500 + i, { species: 'bigfoot', color: SPECIES.bigfoot.colors[0], sex: 'M', shrink: 1, x: f * (o.v ?? 0) * 0.033, y: 0, run: !!o.run, brain, mover, t: 1000 + f * 33, face: 1, fps: 60, foe: { d: 18, half: 5, tall: 21 }, prey: { d: 18, half: 5, tall: 21 }, alpha: 0 }); put(i + 1, img, n); });
  SPECIES.bigfoot.colors.slice(1).forEach((q, i) => put(C.length + 1 + i, M.beastFrame('bigfoot', { color: q, sex: 'F', shrink: 0.92 }), 'color ' + (i + 2)));
  const d = D.deadFrame({ species: 'bigfoot', color: SPECIES.bigfoot.colors[0], sex: 'M', shrink: 1, seed: 0.3, car: { meat: 100, m0: 100, rotAt: 1e6, cause: 'vejez' }, tick: 0 }); put(C.length + 4, d.img, 'muerto');
  const z = document.createElement('canvas'), k = 3; z.width = c.width * k; z.height = c.height * k; const y = z.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, z.width, z.height); return z.toDataURL();
});
await writeFile(`${salida}/lamina.png`, Buffer.from(hojas.split(',')[1], 'base64')); console.log(malo.length ? malo.join('\n') : 'Todo bien', salida); await nav.close(); srv.close();
