// ¿Qué tan lejos de donde se toca queda el centro de un pueblo nuevo (y con él, su frontera)? Prueba una casilla de cada tantas de la isla.
//   node herramientas/centro-pueblo.mjs SEMILLA CARPETA          RAIZ=otra mide otra versión; EN=x,y pone la gente ahí en vez del peor caso
// Después pone seis aldeanos en el lugar y saca la foto. Termina con 1 si hay errores o si alguno queda fuera de la frontera.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '2026', sal = '/tmp/centro'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sal, { recursive: true });
const nav = await pw.chromium.launch(), errs = [], pag = await nav.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2, locale: 'es' }); pag.on('pageerror', e => errs.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 50000 });
const d = await pag.evaluate(async () => {
  const { onRock, campNear = (await import('/src/world/camp-spot.js')).campNear } = await import('/src/world/ground.js'), { isWater } = await import('/src/world/dry-land.js'), { landField } = await import('/src/world/townplan.js'), g = __sb.grid, L = []; __sb.clock.speed = 0;
  for (let y = 0; y < g.h; y += 4) for (let x = 0; x < g.w; x += 4) { if (!g.passable(x, y) || isWater(g, x, y) || onRock(g, x, y)) continue; const c = campNear(g, x, y); L.push([Math.hypot(c[0] - x, c[1] - y), x, y, landField(g, c, 12).D[y * g.w + x] > 12]); }
  L.sort((a, b) => a[0] - b[0]); const at = k => +L[Math.floor((L.length - 1) * k)][0].toFixed(1);
  return { lugares: L.length, mitad: at(0.5), 'de cada 10, 9': at(0.9), peor: at(1), 'a más de 6': L.filter(l => l[0] > 6).length, 'a más de 10': L.filter(l => l[0] > 10).length, 'lo tocado queda fuera de la frontera': L.filter(l => l[3]).length, donde: L.at(-1).slice(1, 3) };
});
console.log(semilla, JSON.stringify(d));
const [x, y] = process.env.EN?.split(',').map(Number) ?? d.donde;
const r = await pag.evaluate(([x, y]) => {
  const S = __sb, g = S.grid, at = [[0, 0], [1, 0], [-1, 0], [0, 1], [2, 0], [1, 1]], gente = at.map(([a, b]) => S.summon(x + a, y + b)).filter(e => e != null); S.simulate(5);
  const s = document.querySelector('.stage'), c = S.cam, [cx, cy] = S.village.center; S.clock.tick = Math.floor(S.clock.tick / 3600) * 3600 + 1800; c.z = 3.4; c.x = s.clientWidth / 2 - (x + cx) * 3 * c.z; c.y = s.clientHeight / 2 - (y + cy) * 3 * c.z;
  return { tocado: [x, y], centro: S.village.center, afuera: gente.filter(e => { const p = S.world.get(e, 'Position'); return g.terr[Math.floor(p.y) * g.w + Math.floor(p.x)] < 0; }).length, gente: gente.length };
}, [x, y]);
console.log(JSON.stringify(r)); await pag.waitForTimeout(2000); await pag.screenshot({ path: path.join(sal, `${semilla}.png`) }); await nav.close(); srv.close();
if (r.afuera) errs.push(`${r.afuera} de ${r.gente} quedaron fuera de su frontera`); if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
