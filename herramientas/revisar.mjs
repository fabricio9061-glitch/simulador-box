// Prueba rápida antes de subir una versión: abre el juego entero en un navegador sin ventana, avisa de cualquier error,
// simula unos días y saca capturas. Necesita Node y Playwright (npm i playwright, fuera del repositorio si se puede).
//
//   node herramientas/revisar.mjs                              carga, simula medio día y saca una captura
//   node herramientas/revisar.mjs --semilla 777 --dias 24      un año entero (24 días) en otra isla
//   node herramientas/revisar.mjs --aldeanos 8 --zoom 4        con aldeanos y la cámara más cerca
//   node herramientas/revisar.mjs --en 80,55 --zoom 6          mirando una casilla
//   node herramientas/revisar.mjs --celular                    con pantalla de celular
//   --salida carpeta                                           dónde dejar las capturas (por defecto, la temporal del sistema)
//
// Termina con código 1 si hubo errores. Además de esto hay que MIRAR las capturas: los números solos no muestran lo feo.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, def) => { const i = process.argv.indexOf('--' + n); return i < 0 ? def : process.argv[i + 1]; };
const semilla = arg('semilla', '2026'), dias = +arg('dias', 0.5), aldeanos = +arg('aldeanos', 0), zoom = +arg('zoom', 3);
const celular = process.argv.includes('--celular'), en = arg('en', null)?.split(',').map(Number);
const salida = path.resolve(arg('salida', path.join(os.tmpdir(), 'simulador-box')));
const { chromium } = createRequire(import.meta.url)('playwright');

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const servidor = http.createServer(async (req, res) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try {
    if (!f.startsWith(RAIZ + path.sep)) throw 0;
    const datos = await readFile(f);
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(datos);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}/`;

const nav = await chromium.launch(), errores = [];
const pag = await nav.newPage(celular ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
pag.on('pageerror', e => errores.push(e.stack ?? String(e)));
pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errores.push(`${m.text()} ${m.location().url}`); });
await pag.addInitScript(seed => {
  localStorage.setItem('simuladorbox.shaders', '1');                      // sin placa de video se apagarían solos por lentos
  window.claude = { hot: { data: { seed } } };                            // así start() de main.js entra directo a esa isla
}, +semilla);
try {
  await pag.goto(`${base}?jugar`);
  await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
  const datos = () => pag.evaluate(() => {
    const cuenta = {};
    for (const e of __sb.world.query('Species')) { const id = __sb.world.get(e, 'Species').id ?? __sb.world.get(e, 'Species'); cuenta[id] = (cuenta[id] ?? 0) + 1; }
    for (const c of __sb.grid.critters) cuenta[c.k] = (cuenta[c.k] ?? 0) + 1;
    return { semilla: __sb.params.seed, dia: __sb.clock.day, vivos: cuenta };
  });
  await pag.evaluate(() => { __sb.clock.speed = 0; });
  const lugar = en ?? await pag.evaluate(() => {                         // tierra firme lo más cerca posible del centro
    const m = __sb.map, W = m.w ?? m.W, H = m.h ?? m.H; let mejor = null, d0 = 1e9;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = m.bio[y * W + x], d = Math.hypot(x - W / 2, y - H / 2); if (b === 5 && d < d0) { d0 = d; mejor = [x, y]; } }
    return mejor ?? [W >> 1, H >> 1];
  });
  for (let i = 0; i < aldeanos; i++) await pag.evaluate(([x, y]) => __sb.summon(x, y), [lugar[0] + (i % 3), lugar[1] + (i / 3 | 0)]);
  console.log('Al empezar:', JSON.stringify(await datos()));
  const t0 = Date.now();
  for (let falta = Math.round(dias * 3600); falta > 0; falta -= 300) await pag.evaluate(n => __sb.simulate(n), Math.min(300, falta));
  console.log(`Después de ${dias} días (${((Date.now() - t0) / 1000).toFixed(0)} s):`, JSON.stringify(await datos()));
  console.log('Muertes por causa:', JSON.stringify(await pag.evaluate(() => __sb.stats.deathsOf ?? {})));
  await mkdir(salida, { recursive: true });
  const foto = async (nombre, z) => {
    await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; if (z) { c.z = z; c.x = s.clientWidth / 2 - (x + 0.5) * 6 * z; c.y = s.clientHeight / 2 - (y + 0.5) * 6 * z; } }, [...lugar, z]);
    await pag.waitForTimeout(1500);
    const f = path.join(salida, `${nombre}-${semilla}.png`); await pag.screenshot({ path: f }); console.log('Captura:', f);
  };
  await foto('isla', 0); await foto('cerca', zoom);
} catch (e) { errores.push(e.stack ?? String(e)); }
await nav.close(); servidor.close();
if (errores.length) { console.error(`\n${errores.length} errores:\n` + [...new Set(errores)].slice(0, 10).join('\n')); process.exit(1); }
console.log('\nSin errores.');
