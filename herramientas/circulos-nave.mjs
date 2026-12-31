// Los círculos que deja la nave nodriza en el pasto: node herramientas/circulos-nave.mjs [semilla] [días] [carpeta] [--celular]
// Llama a la nave de verdad, espera la marca, la fotografía de cerca y de lejos, guarda y abre con la marca puesta, sigue los días pedidos (tiene que irse sola
// a los dos). Con PARTE=biomas no llama a la nave: pone la marca a mano, de día, en cada bioma y con cada edad. Con PARTE=ms mide cuánto tarda en armarse
// el pasto con marcas y sin ellas. Las partes no dependen entre sí: se pueden correr a la vez (menos ms, que se mide sola).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = process.argv.slice(2).filter(a => !a.startsWith('--')), celular = process.argv.includes('--celular');
const PARTE = process.env.PARTE ?? 'nave', semilla = +(arg[0] ?? 2026), dias = +(arg[1] ?? 3), salida = arg[2] ?? '/tmp/circulos-nave';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage(celular ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const foto = async (n, x, y, z) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(2500); await pag.screenshot({ path: path.join(salida, n + '.png') }); };
const paso = n => pag.evaluate(n => { for (let i = 0; i < n; i += 200) __sb.simulate(Math.min(200, n - i)); }, n);
// el lugar con más pasto parejo de la isla, por bioma
const lugar = await pag.evaluate(() => {
  __sb.clock.speed = 0; const g = __sb.grid, m = __sb.map, L = {};
  for (let y = 6; y < m.H - 6; y += 2) for (let x = 6; x < m.W - 6; x += 2) { const b = m.bio[y * m.W + x]; let n = 0; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) { const i = (y + a) * m.W + x + c; if (m.bio[i] === b && g.grass[i] > 0.25 && !g.built[i] && !g.blocked[i]) n++; } if (n > (L[b]?.n ?? 30)) L[b] = { x, y, n }; }
  return L;
});
const [bio, P] = Object.entries(lugar).sort((a, b) => b[1].n - a[1].n)[0]; console.log('lugar', bio, JSON.stringify(P), 'biomas con pasto:', Object.keys(lugar).join(' '));
if (PARTE === 'nave') {
await foto('0-antes', P.x, P.y, 5);
const antes = await pag.evaluate(([x, y]) => { __sb.ship(x, y); const t0 = __sb.clock.tick; while (!__sb.grid.laid?.length && __sb.clock.tick - t0 < 3000) __sb.simulate(10); return { laid: __sb.grid.laid, tardó: __sb.clock.tick - t0 }; }, [P.x, P.y]);
ver(antes.laid?.length > 0, 'la nave deja la marca', JSON.stringify(antes));
await pag.evaluate(() => { while (__sb.grid.nave) __sb.simulate(20); }); const L = await pag.evaluate(() => __sb.grid.laid); console.log('marcas al irse', JSON.stringify(L));
const O = L.at(-1); await foto('1-recien', O.x, O.y, 5); await foto('1-lejos', O.x, O.y, 1.6); await foto('1-muy-lejos', O.x, O.y, 0.9);
const g1 = await pag.evaluate(() => { const a = JSON.stringify(__sb.grid.laid), ok = __sb.load(JSON.parse(JSON.stringify(__sb.snapshot()))); return { ok, igual: a === JSON.stringify(__sb.grid.laid) }; });
ver(g1.ok !== false && g1.igual, 'se guarda y se abre con la marca', JSON.stringify(g1)); await foto('2-abierta', O.x, O.y, 5);
for (let d = 1; d <= dias * 2; d++) { await paso(1800); if (d <= 5) await foto(`3-a-los-${d / 2}-dias`, O.x, O.y, 5); }
const fin = await pag.evaluate(() => ({ marcas: __sb.grid.laid, seres: __sb.grid.critters.filter(c => !c.gone).length })); console.log('al final', JSON.stringify(fin));
}
if (PARTE === 'ms') {
// cuánto tarda el dibujo del pasto con marcas y sin ellas, de cerca y rehaciendo todo
const ms = await pag.evaluate(async ([X, Y]) => {
  const v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0], { drawGrass } = await import(`/src/render/grass.js${v}`), g = __sb.grid, was = [{ x: X + 0.5, y: Y + 0.5, at: __sb.clock.tick }], out = {};
  const x = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 }).getContext('2d'); let now = 1e7;
  for (const [n, l] of [['calienta', was], ['con', was], ['sin', []], ['con2', was], ['sin2', []]]) { g.laid = l; const t = performance.now(); for (let i = 0; i < 30; i++) { now += 2000; drawGrass(x, g, { x: 640 - was[0].x * 30, y: 400 - was[0].y * 30, z: 5 }, 1280, 800, now); } out[n] = +((performance.now() - t) / 30).toFixed(2); }
  return out;
}, [P.x, P.y]);
console.log('ms por rehecha entera del pasto a la vista', JSON.stringify(ms));
}
if (PARTE === 'biomas') {
  await paso(1300 - await pag.evaluate(() => __sb.clock.tick % 3600));         // de día
  { const q = lugar[5] ?? P; await pag.evaluate(([x, y]) => { __sb.grid.laid = [[0, 0], [5, 6], [-8, 1]].map(([a, b]) => ({ x: x + a + 0.5, y: y + b + 0.5, at: __sb.clock.tick })); }, [q.x, q.y]); await foto('vecinas', q.x, q.y, 6); }   // tres marcas pegadas: ninguna corta a la otra
  for (const [b, q] of Object.entries(lugar)) for (const edad of [0, 0.6, 1.1]) {
    await pag.evaluate(([x, y, a]) => { __sb.grid.laid = [{ x: x + 0.5, y: y + 0.5, at: __sb.clock.tick - Math.round(a * 3600) }]; }, [q.x, q.y, edad]); await foto(`bioma-${b}-${edad}`, q.x, q.y, 6);
  }
}
await nav.close(); srv.close();
if (malo.length) { console.error(`\n${malo.length} fallas:\n` + [...new Set(malo)].slice(0, 12).join('\n')); process.exit(1); }
console.log('\nSin errores.');
