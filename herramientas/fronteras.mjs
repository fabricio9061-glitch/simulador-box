// Un pueblo solo en una isla chica, con mar todo alrededor: su frontera se tiene que ver, y el botón «Fronteras» la tiene que esconder.
//   node herramientas/fronteras.mjs SEMILLA CARPETA [radio de la isla=9] [días=1]
// Saca la foto de cerca, de lejos y con las fronteras escondidas, y la del menú en computadora y celular. Termina con 1 si algo falla.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '2026', sal = '/tmp/fronteras', radio = '9', dias = '1'] = process.argv.slice(2);
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sal, { recursive: true });
const nav = await chromium.launch(), errs = [];
const abrir = async o => {
  const p = await nav.newPage(o); p.on('pageerror', e => errs.push(String(e.stack ?? e)));
  await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '1'); if (!localStorage.getItem('simuladorbox.opciones')) localStorage.setItem('simuladorbox.opciones', '{"lang":"es"}'); window.claude = { hot: { data: { seed } } }; }, +semilla);
  await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);
  await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 }); await p.evaluate(() => { __sb.clock.speed = 0; }); return p;
};
const pag = await abrir({ viewport: { width: 1280, height: 800 } });
const [cx, cy] = await pag.evaluate(R => {                                     // levanta una isla en el mar, lejos de la costa
  const S = __sb, { W, H, bio, elev } = S.map; let at = null, far = 0;
  for (let y = R + 4; y < H - R - 4; y += 2) for (let x = R + 4; x < W - R - 4; x += 2) { let d = 99; for (let b = -R - 8; b <= R + 8; b += 2) for (let a = -R - 8; a <= R + 8; a += 2) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && bio[Y * W + X] > 1) d = Math.min(d, Math.hypot(a, b)); } if (d > far) { far = d; at = [x, y]; } }
  const [cx, cy] = at;
  for (let y = cy - R - 3; y <= cy + R + 3; y++) for (let x = cx - R - 3; x <= cx + R + 3; x++) { const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / (R * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5))); if (d < 1.3) elev[y * W + x] = S.params.sea + (1 - d) * 0.22; }
  S.paint(cx, cy, 2, 'wet'); return at;
}, +radio);
await pag.waitForTimeout(1500);
await pag.evaluate(([x, y]) => { for (let i = 0; i < 4; i++) __sb.summon(x + i % 2, y + (i >> 1)); }, [cx, cy]);
for (let t = 0; t < dias * 3600; t += 300) await pag.evaluate(() => __sb.simulate(300));
const dato = await pag.evaluate(([cx, cy, R]) => { const g = __sb.grid, c = {}; for (let y = cy - R - 3; y <= cy + R + 3; y++) for (let x = cx - R - 3; x <= cx + R + 3; x++) if (g.terrainPassable(x, y)) { const k = g.terr?.[y * g.w + x]; c[k] = (c[k] ?? 0) + 1; } return { casillas: c, colores: g.terrColors, pueblo: __sb.village?.center }; }, [cx, cy, +radio]);
console.log('De quién es la isla:', JSON.stringify(dato));
const foto = async (p, n, z) => { if (z) await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; __sb.clock.tick = Math.floor(__sb.clock.tick / 3600) * 3600 + 1800; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [cx, cy, z]); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(sal, n + '.png') }); };
await foto(pag, 'cerca', 5); await foto(pag, 'lejos', 1.6);
if (process.argv.includes('--antes')) { await nav.close(); srv.close(); process.exit(0); }
// El botón: esconde, se recuerda y vuelve.
const pinta = p => p.evaluate(async ([cx, cy]) => {                            // ¿hay línea del color del reino alrededor de la isla?
  const v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { drawBorders } = await import(`/src/render/borders.js${v}`), c = document.createElement('canvas'); c.width = c.height = 400;
  const x = c.getContext('2d'); for (let k = 0; k < 30; k++) drawBorders(x, __sb.grid, { x: 200 - cx * 30, y: 200 - cy * 30, z: 5 }, 400, 400, 99);
  const d = x.getImageData(0, 0, 400, 400).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n;
}, [cx, cy]);
const ver = await pinta(pag); await pag.keyboard.press('k'); const no = await pinta(pag); await foto(pag, 'escondidas', 5); await pag.keyboard.press('k'); const otra = await pinta(pag);
console.log('Puntos pintados: a la vista', ver, '· escondidas', no, '· otra vez', otra);
if (!ver || no || otra !== ver) errs.push('La frontera no se ve, no se esconde o no vuelve');
await Promise.all([['menu-pc', { viewport: { width: 1280, height: 800 } }], ['menu-celular', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['menu-acostado', { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]].map(async ([n, o]) => {
  const p = n === 'menu-pc' ? pag : await abrir(o); await p.evaluate(() => { document.querySelector('[data-c="civ"]').click(); });
  await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('[data-v="borders"]').scrollIntoView({ inline: 'center', block: 'nearest' })); await foto(p, n);
  const mal = await p.evaluate(() => { const L = [...document.querySelectorAll('[data-v]')].filter(b => b.offsetParent).map(b => [b.dataset.v, b.getBoundingClientRect()]), out = []; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i][1], b = L[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(L[i][0] + '/' + L[j][0]); } return out; });
  if (mal.length) errs.push(`Botones encimados en ${n}: ${mal}`);
}));
await nav.close(); srv.close(); if (errs.length) { console.error(errs.join('\n')); process.exit(1); } console.log('Sin errores');
