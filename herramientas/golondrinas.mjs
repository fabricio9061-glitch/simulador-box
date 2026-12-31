// La golondrina decide: qué hace, cuánto come, los nidos y las crías.  node herramientas/golondrinas.mjs [semilla] [días] [carpeta de fotos]
// RAIZ=otra carpeta: mide otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3', dir = '/tmp/golondrinas'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(() => {
  __sb.clock.speed = 0; const was = globalThis.__sbDeath, D = window.__muertes = {}; globalThis.__sbDeath = (c, why) => { if (c.k === 'swallow') { const k = `${c.young ? 'pichón' : 'grande'} (${why})`; D[k] = (D[k] ?? 0) + 1; } was?.(c, why); };
});
const FOTOS = { barro: "o.den === 3 || o.den === 2", nido: "o.s === 'roost' && !g.swallowNests[o.nest].built && g.swallowNests[o.nest].mud > 4", empolla: "o.s === 'roost' && o.want === 'Brood'", pichones: 'o.young && o.inNest' }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { const g = __sb.grid, c = __sb.cam, e = document.querySelector('.stage'), k = g.critters.find(o => o.k === 'swallow' && !o.gone && !o.away && eval(s)); __sb.select(null); c.z = 16; c.x = e.clientWidth / 2 - k.x * 6 * 16; c.y = e.clientHeight / 2 - (k.y - k.z) * 6 * 16; }, sel); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}.png` }); };
for (let i = 0; i < +dias * 2; i++) {
  const N = {};
  for (let j = 0; j < 45; j++) {
    const l = await p.evaluate(() => { const S = __sb, N = {}; for (let i = 0; i < 40; i += 10) { S.simulate(10); for (const c of S.grid.critters) if (c.k === 'swallow' && !c.gone && !c.away && !c.inNest) { const k = c.s === 'fly' ? c.bug ? 'lleva' : c.den ? 'barro' : c.prey ? 'atrapa' : c.want ?? 'vuela' : c.s === 'roost' ? `nido:${c.want ?? ''}` : c.s; N[k] = (N[k] ?? 0) + 1; } } return N; });
    for (const [k, v] of Object.entries(l)) N[k] = (N[k] ?? 0) + v;
    for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => { const g = __sb.grid; return g.critters.some(o => o.k === 'swallow' && !o.gone && !o.away && eval(s)); }, s)) { hechas.add(n); await foto(n, s); }
  }
  console.log(((i + 1) / 2).toFixed(1), JSON.stringify(N), await p.evaluate(() => {
    const g = __sb.grid, e = g.eth ?? {}, l = g.critters.filter(c => c.k === 'swallow' && !c.gone && !c.away), of = (k, y) => { const v = l.filter(c => !!c.young === y).map(c => c[k] ?? 1).sort((a, b) => a - b); return v.length ? `${v[0].toFixed(2)}~${v[v.length >> 1].toFixed(2)}` : '-'; }, n = (g.swallowNests ?? []).filter(n => !n.gone);
    return `${l.filter(c => !c.young).length} grandes comida ${of('vf', false)} aliento ${of('ve', false)} sueño ${of('vs', false)}, ${l.filter(c => c.young).length} jóvenes comida ${of('vf', true)} suerte ${of('rate', false)} | nidos ${n.filter(n => n.built).length} hechos, ${n.filter(n => !n.built).length} sin hacer, huevos ${n.reduce((s, n) => s + (n.eggs ?? 0), 0)} | bichos ${(g.bugs ?? []).filter(b => !b.gone && ['fly', 'mosquito', 'butterfly'].includes(b.k)).length} | murieron ${JSON.stringify(window.__muertes)} ${Object.entries(e).filter(([k]) => k.startsWith('golondrina')).map(([k, v]) => `${k} ${v}`).join(', ')}`;
  }));
}
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
