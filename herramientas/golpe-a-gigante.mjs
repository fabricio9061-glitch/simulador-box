// La gente pegándole a uno enorme, desde todos los lados: node herramientas/golpe-a-gigante.mjs [carpeta] [gigante] [raza]
// Arma una pelea del simulador (doce contra uno; N=1000: mil), y de cada piña, empujón, agarrón o patada mide dónde quedan las manos: si van para atrás del cuerpo o más lejos de lo que da el brazo, lo avisa.
// Guarda FOTOS=6 cuadros de cerca del momento en que llegan los golpes. CON=0: sin fotos.
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [salida, gigante, raza] = [process.argv[2] ?? '/tmp/gigante', process.argv[3] ?? 'coloso', process.argv[4] ?? 'man'], { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { let d = await readFile(f); if (f.endsWith('rig-human.js')) d = String(d).replace(/folkGesture\((G\.way.*?, G)\)/, '(globalThis.MIDE ?? ((g) => g))(folkGesture($1), B, G)'); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 640 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/404|favicon/.test(m.text() + m.location().url) && malo.push(m.text()));
await pag.addInitScript(() => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed: 11 } } }; });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 90000 });
await pag.evaluate(([g, h, n]) => __sb.fight({ sides: [[[h, n]], [[g, 1]]], place: 'meadow', mode: 'end' }), [gigante, raza, +(process.env.N ?? 12)]); await pag.waitForTimeout(1500); await pag.waitForFunction(() => __sb.grid.arena && __sb.playing, null, { timeout: 60000 });
await pag.evaluate(({ g }) => {
  const S = __sb, w = S.world; S.clock.speed = 0; window.C = { n: 0, atras: 0, largo: 0, peor: [0, 0], modos: {}, gap: [99, -99] }; window.G = [...w.query('Species', 'Position')].find(e => w.get(e, 'Species').id === g);
  window.MIDE = (z, B, G) => { if (G.way === 'haul' || G.way === 'tug') return z; C.n++; C.modos[G.way] = (C.modos[G.way] ?? 0) + 1; C.gap = [Math.min(C.gap[0], G.gap), Math.max(C.gap[1], G.gap)]; const hit = G.u > -0.5 && G.u < 2 && G.way !== 'kick', x = Math.min(z.far[0], z.near[0]), l = Math.max(Math.hypot(z.far[0], z.far[1] - 1), Math.hypot(z.near[0], z.near[1] - 1)) / B.arm; if (hit && G.way !== 'caught' && x < 0) { C.atras++; window.YA = 1; } if (l > 1.25) C.largo++; C.peor = [Math.min(C.peor[0], x), Math.max(C.peor[1], l)]; if (hit) window.PEGA = 1; return z; };
}, { g: gigante });
const fotos = process.env.CON === '0' ? 0 : +(process.env.FOTOS ?? 6); let k = 0;
for (let i = 0; i < +(process.env.PASOS ?? 400); i++) {
  const pega = await pag.evaluate(() => { const S = __sb, w = S.world, c = S.cam, p = w.get(G, 'Position'); if (!p) return null; window.PEGA = 0; S.simulate(1); c.z = 11; c.x = innerWidth / 2 - p.x * 6 * c.z; c.y = innerHeight * 0.62 - p.y * 6 * c.z; S.draw(); return window.PEGA; });
  if (pega == null) break; if (pega && k < fotos && i % 7 === 0) await pag.screenshot({ path: `${salida}/${gigante}-${raza}-${++k}.png` });
}
const C = await pag.evaluate(() => C); console.log(gigante, raza, JSON.stringify(C)); if (C.atras) malo.push(`${C.atras} de los golpes, con las manos para atrás`); if (C.largo) malo.push(`${C.largo} cuadros con los brazos estirados`); if (!C.n) malo.push('nadie pegó');
await nav.close(); srv.close(); console.log(malo.length ? 'MAL: ' + [...new Set(malo)].slice(0, 6).join('\n') : 'Todo bien'); process.exit(malo.length ? 1 : 0);
