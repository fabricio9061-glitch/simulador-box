// node --test herramientas/prueba-dedo.mjs   (Playwright con Chromium). Construir con el dedo: la obra se acomoda en el mapa y recién se hace con «Poner».
// ACOSTADO=1: el celular de costado. FOTOS=carpeta guarda capturas.
import assert from 'node:assert/strict'; import http from 'node:http'; import path from 'node:path'; import test from 'node:test';
import { mkdir, readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { TILE } from '../src/render/terrain-render.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const raiz = fileURLToPath(new URL('../', import.meta.url)), fotos = process.env.FOTOS, lado = !!process.env.ACOSTADO;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
test('Con el dedo la obra se acomoda antes de ponerla', async t => {
  const servidor = http.createServer(async (q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(raiz)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': tipos[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok)); t.after(() => servidor.close());
  const nav = await chromium.launch(); t.after(() => nav.close());
  const pag = await nav.newPage({ locale: 'es-AR', viewport: lado ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: fotos ? 2 : 1, hasTouch: true, isMobile: true }), errores = [];
  pag.on('pageerror', e => errores.push(e.stack));
  await pag.addInitScript(() => { window.claude = { hot: { data: { seed: 2026, size: 0, start: 'god' } } }; });
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
  const V = await pag.evaluate(async () => /main\.js\?v=(\d+)/.exec(await (await fetch('/index.html')).text())[1]);
  const foto = async n => { if (!fotos) return; await mkdir(fotos, { recursive: true }); await pag.waitForTimeout(500); await pag.screenshot({ path: path.join(fotos, `${n}${lado ? '-acostado' : ''}.png`) }); };
  await pag.evaluate(async v => {
    const s = __sb, g = s.grid; s.clock.speed = 0; const F = await import(`/src/world/footprint.js?v=${v}`);
    let at = null; for (let y = 12; y < g.h - 12 && !at; y++) for (let x = 12; x < g.w - 12 && !at; x++) if (F.workFits(s.world, g, x, y, 5) && F.workFits(s.world, g, x - 9, y + 9, 5)) at = [x, y];
    for (let k = 0; k < 3; k++) s.summon(at[0] - 9 + k, at[1] + 9);
    window.D = { casas: () => [...s.world.query('Structure', 'Position')].filter(e => s.world.get(e, 'Structure').kind === 'barracks').map(e => { const p = s.world.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; }), cam: () => [Math.round(s.cam.x), Math.round(s.cam.y)] };
    s.cam.z = 3; s.cam.x = innerWidth / 2 - at[0] * 18; s.cam.y = innerHeight * 0.42 - at[1] * 18;
  }, V);
  // La marca que se ve: su rectángulo en la pantalla y lo que dice.
  const marca = () => pag.evaluate(() => { const C = CanvasRenderingContext2D.prototype, d = C.fillText, r = C.rect; let box = null, text = ''; C.fillText = function (s, ...q) { if (/×/.test(s)) text = s; return d.call(this, s, ...q); }; C.rect = function (...q) { if (this.canvas.isConnected) box = q; return r.apply(this, q); }; try { __sb.draw(); __sb.draw(); } finally { C.fillText = d; C.rect = r; } return { box, text, boton: document.getElementById('place').hidden ? null : document.getElementById('place').textContent }; });
  const cdp = await pag.context().newCDPSession(pag), dedo = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  const arrastrar = async ([x, y], [a, b]) => { await dedo('touchStart', [x, y]); for (let k = 1; k <= 5; k++) await dedo('touchMove', [x + (a - x) * k / 5, y + (b - y) * k / 5]); await dedo('touchEnd'); };
  const medio = m => [m.box[0] + m.box[2] / 2, m.box[1] + m.box[3] / 2], tocar = (x, y) => pag.touchscreen.tap(x, y), casas = () => pag.evaluate(() => D.casas()), cam = () => pag.evaluate(() => D.cam());
  await pag.locator('.dock [data-c="build"]').tap(); await pag.locator('.tiles [data-t="barracks"]').tap();
  let m = await marca(); assert.ok(m.text.startsWith('5'), `se ve al elegirla (${m.text})`); assert.equal(m.boton, 'Poner', 'arranca donde entra'); await foto('1-elegida');
  const choca = await pag.evaluate(() => { const R = s => { const e = document.querySelector(s); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }, a = R('#place'); return ['#side', '#info', '.dock', '.top', '#toast', '#feat'].filter(s => { const b = R(s); return b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); });
  assert.deepEqual(choca, [], 'el botón no tapa nada');
  const c0 = await cam(), p = medio(m); await arrastrar(p, [p[0] + 40, p[1] - 38]); const m2 = await marca();
  assert.deepEqual(await cam(), c0, 'al arrastrar la marca el mapa queda quieto'); assert.ok(Math.abs(m2.box[0] - m.box[0] - 40) <= TILE * 3 && m2.box[0] > m.box[0] && m2.box[1] < m.box[1], 'la marca sigue al dedo'); assert.deepEqual(await casas(), [], 'acomodarla no la pone'); await foto('2-corrida');
  const libre = lado ? [300, 300] : [330, 640]; await arrastrar(libre, [libre[0] - 30, libre[1] + 20]); const c1 = await cam(), m3 = await marca();
  assert.ok(Math.abs(c1[0] - c0[0] + 30) <= 1 && Math.abs(c1[1] - c0[1] - 20) <= 1, `afuera de la marca se mueve el mapa (${c0} ${c1})`); assert.ok(Math.abs(m3.box[0] - m2.box[0] + 30) <= 1, 'la marca queda en su lugar del mundo');
  const q = lado ? [330, 120] : [110, 260]; await tocar(...q); const m4 = await marca(), z = medio(m4); assert.ok(Math.abs(z[0] - q[0]) < 40 && Math.abs(z[1] - q[1]) < 45, `al tocar otro lugar va para ahí (${z})`); assert.deepEqual(await casas(), [], 'un toque no la pone'); await foto('3-otro-lugar');
  // Dos dedos, el zoom; la marca sigue.
  await dedo('touchStart', [150, 200]); await dedo('touchStart', [150, 200], [220, 260]); await dedo('touchMove', [140, 190], [232, 272]); await dedo('touchEnd'); assert.deepEqual(await casas(), []); assert.ok((await marca()).boton, 'la marca sigue después del zoom');
  // Soltar y elegir de nuevo la trae al medio, donde entra.
  await pag.locator('[data-drop]').tap(); assert.equal((await marca()).boton, null, 'al soltarla se va el botón');
  await pag.evaluate(([x, y]) => { __sb.cam.z = 3; __sb.cam.x = x; __sb.cam.y = y; }, c0);
  await pag.locator('.dock [data-c="build"]').tap(); await pag.locator('.tiles [data-t="barracks"]').tap(); m = await marca(); assert.equal(m.boton, 'Poner');
  await pag.locator('#place').tap(); assert.equal((await casas()).length, 1, `con el botón queda puesta (${await pag.locator('#toast').textContent()})`); m = await marca(); assert.equal(m.boton, 'Listo'); await foto('4-puesta');
  await pag.locator('#place').tap({ force: true }); assert.equal((await casas()).length, 1, 'otro toque en el botón no pone dos');
  const e = medio(m); await arrastrar(e, [e[0] + 20, e[1]]); m = await marca(); assert.equal(m.boton, 'No entra'); await foto('5-no-entra'); await pag.locator('#place').tap({ force: true }); assert.equal((await casas()).length, 1);
  assert.deepEqual(errores, []);
});
