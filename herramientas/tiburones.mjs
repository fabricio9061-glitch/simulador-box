// El tiburón decide: qué hace, cuánto come, a quién caza y si crían.  node herramientas/tiburones.mjs [semilla] [días] [carpeta de fotos]
// MAS=4: suelta esos de más. RAIZ=otra carpeta: mide otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3', dir = '/tmp/tiburones'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(async n => {
  const S = __sb, g = S.grid; S.clock.speed = 0; const l = g.critters.filter(c => c.k === 'shark' && !c.young);
  if (n && l.length) { const { newShark } = await import('/src/world/critter-life.js'); for (let k = 0; k < n; k++) { const q = l[k % l.length]; g.critters.push(newShark(g.lakes[q.L], q.x, q.y, k % 2 ? 'M' : 'F', Math.random, { born: -40000 })); } }
  const was = globalThis.__sbDeath, D = window.__muertes = {}; globalThis.__sbDeath = (c, why) => { if (why === 'tiburón' || c.k === 'shark') { const k = c.k === 'shark' ? `TIBURÓN (${why})` : c.k; D[k] = (D[k] ?? 0) + 1; } was?.(c, why); };
}, +(process.env.MAS ?? 0));
const FOTOS = { caza: 'o._fish', sigue: "o.want === 'Court' && o.s === 'swim'", descansa: "o.want === 'Sleep' && o.s === 'swim'", juntos: "o.want === 'Social'" }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { const c = __sb.cam, e = document.querySelector('.stage'), k = __sb.grid.critters.find(o => o.k === 'shark' && !o.gone && eval(s)); __sb.select(null); c.z = 12; c.x = e.clientWidth / 2 - k.x * 6 * 12; c.y = e.clientHeight / 2 - k.y * 6 * 12; }, sel); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}.png` }); };
for (let i = 0; i < +dias * 2; i++) {
  const N = {};
  for (let j = 0; j < 45; j++) {
    const l = await p.evaluate(() => { const S = __sb, N = {}; for (let i = 0; i < 40; i += 10) { S.simulate(10); for (const c of S.grid.critters) if (c.k === 'shark' && !c.gone) { const k = c.s === 'swim' ? c._fish ? 'pez' : c.want ?? 'nada' : c.s; N[k] = (N[k] ?? 0) + 1; } } return N; });
    for (const [k, v] of Object.entries(l)) N[k] = (N[k] ?? 0) + v;
    for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => __sb.grid.critters.some(o => o.k === 'shark' && !o.gone && eval(s)), s)) { hechas.add(n); await foto(n, s); }
  }
  console.log(((i + 1) / 2).toFixed(1), JSON.stringify(N), await p.evaluate(() => { const g = __sb.grid, e = g.eth ?? {}, n = k => g.critters.filter(c => c.k === k && !c.gone && (k !== 'pfish' || g.lakes[c.L]?.sea)).length; return g.critters.filter(c => c.k === 'shark' && !c.gone).map(c => `${c.sex}${c.young ? 'c' : ''}:${(c.vf ?? 1).toFixed(2)}/${(c.vs ?? 1).toFixed(2)}${c.preg != null ? '/preñada' : ''}`).join(' ') + ' | mar ' + ['pfish', 'duck', 'seal', 'penguin', 'octopus', 'turtle', 'seaotter'].map(k => `${k} ${n(k)}`).join(', ') + ' | comieron ' + JSON.stringify(window.__muertes) + ' ' + Object.entries(e).filter(([k]) => k.startsWith('tiburon')).map(([k, v]) => `${k} ${v}`).join(', '); }));
}
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
