// Cuánto le cambia la vida a cada especie cómo vive (world/lifespan.js), y de qué se muere: node herramientas/vidas.mjs [repo] [semilla] [días] [aldeanos]
// Una línea por especie: cuántos había y hay; sin: los que todavía ganan o pierden 0; gana y pierde: cuántos van para más y para menos de lo que traían;
// medio: cuánto les cambió en promedio (%), por qué, el órgano más gastado y las muertes por causa. Anda también con una versión de antes (sin lo de la vida).
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [raiz = '.', semilla = '2026', dias = '2', gente = '0'] = process.argv.slice(2), RAIZ = path.resolve(raiz), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 700, height: 500 } }), errs = [];
p.on('pageerror', e => errs.push(e.stack));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(n => { const S = __sb, m = S.map; S.clock.speed = 0; window.requestAnimationFrame = () => 0; let b = null, d0 = 1e9;
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { const d = Math.hypot(x - m.W / 2, y - m.H / 2); if (m.bio[y * m.W + x] === 5 && d < d0) { d0 = d; b = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(b[0] + i % 4, b[1] + (i / 4 | 0)); }, +gente);
const cuenta = () => p.evaluate(() => { const S = __sb, W = S.world, out = {}; for (const [e, a] of W.stores.get('Age')) { const c = W.get(e, 'Critter'), k = c ? c.k : W.get(e, 'Species')?.id, T = W.get(e, 'Toll') ?? c?.toll, o = out[k] ??= { n: 0, gana: 0, pierde: 0, medio: 0, por: new Array(8).fill(0), org: 0 }; o.n++; if (T) { let s = 0; for (let i = 4; i < 12; i++) { s += T[i]; o.por[i - 4] += T[i]; } const born = a.max / 3600 - s; if (s > 0) o.gana++; if (s < 0) o.pierde++; o.medio += s / born * 100; o.org = Math.max(o.org, ...T.slice(0, 4)); } } return { d: S.clock.day, out, muertes: S.stats.deathsOf ?? {} }; });
const a = await cuenta(), t0 = Date.now(); for (let i = 0; i < +dias * 12; i++) await p.evaluate(() => __sb.simulate(300));
const z = await cuenta(), QUE = ['enfermedad', 'heridas', 'hambre', 'sed', 'miedo', 'cansancio', 'órganos', 'bien'];
console.log(`isla ${semilla}, ${dias} días en ${(Date.now() - t0) / 1000 | 0} s`);
for (const k of Object.keys({ ...a.out, ...z.out }).sort()) { const o = z.out[k]; console.log(k.padEnd(11), `${a.out[k]?.n ?? 0}→${o?.n ?? 0}`.padEnd(9), o ? `gana ${o.gana} pierde ${o.pierde} medio ${(o.medio / o.n).toFixed(1)}% órg ${o.org.toFixed(2)} | ${o.por.map((v, i) => [QUE[i], v / o.n]).filter(q => Math.abs(q[1]) > 0.02).map(q => `${q[0]} ${q[1].toFixed(2)}`).join(', ')}` : '', '| murieron:', JSON.stringify(z.muertes[k] ?? {})); }
if (errs.length) console.log('ERRORES', errs.slice(0, 3)); await nav.close(); srv.close(); process.exit(errs.length ? 1 : 0);
