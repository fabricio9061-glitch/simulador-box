// Las aves de presa y los murciélagos deciden: qué hacen, cuánto comen, parejas, huevos e hijos.  node herramientas/rapaces.mjs eagle|owl|vulture|bat|monkey|parrot|toucan|sloth|seal|polar|penguin [semilla] [días] [carpeta de fotos]
// RAIZ=otra carpeta: mide otra versión. SOLAS=1: arrancan sin pareja ni territorio, para ver cómo se buscan.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [K = 'eagle', seed = '2026', dias = '3', dir = '/tmp/rapaces'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(([solas, K]) => {
  window.__K = K; __sb.clock.speed = 0; if (solas) for (const c of __sb.grid.critters) if (c.k === window.__K) { c.mate = null; c.floater = true; } const was = globalThis.__sbDeath, D = window.__muertes = {}; globalThis.__sbDeath = (c, why) => { if (c.k === window.__K) { const k = `${c.young ? 'pichón' : 'grande'} (${why})`; D[k] = (D[k] ?? 0) + 1; } was?.(c, why); };
}, [!!process.env.SOLAS, K]);
const FOTOS = { rama: "o.twig && o.s === 'home'", baila: "o.s === 'soar' && o.want === 'Court'", empolla: "o.sit && o.eggs?.w?.[0] > 300 && g.critters.some(m => m === o.mate && m.s === 'nest' && !m.sit)", pichones: 'o.young && o.nest', releva: "o.sit && o.sex === 'M'", joven: "o.young && !o.nest && ['nest', 'roost', 'perch'].includes(o.s)", canta: "['perch', 'roost'].includes(o.s) && o.want === 'Call'" }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { const g = __sb.grid, c = __sb.cam, e = document.querySelector('.stage'), k = g.critters.find(o => o.k === window.__K && !o.gone && !o.away && eval(s)); __sb.select(null); c.z = 16; c.x = e.clientWidth / 2 - k.x * 6 * 16; c.y = e.clientHeight / 2 - (k.y - k.z) * 6 * 16; }, sel); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}.png` }); };
for (let i = 0; i < +dias * 2; i++) {
  const N = {};
  for (let j = 0; j < 45; j++) {
    const l = await p.evaluate(() => { const S = __sb, N = {}; for (let i = 0; i < 40; i += 10) { S.simulate(10); for (const c of S.grid.critters) if (c.k === window.__K && !c.gone && !c.away) { const k = ['nest', 'roost'].includes(c.s) ? `nido:${c.sit ? 'empolla' : c.want ?? ''}` : c.s === 'perch' ? `rama:${c.want ?? ''}` : c.s === 'soar' ? `vuela:${c.want ?? ''}` : c.s; N[k] = (N[k] ?? 0) + 1; } } return N; });
    for (const [k, v] of Object.entries(l)) N[k] = (N[k] ?? 0) + v;
    for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => { const g = __sb.grid; return g.critters.some(o => o.k === window.__K && !o.gone && !o.away && eval(s)); }, s)) { hechas.add(n); await foto(n, s); }
  }
  console.log(((i + 1) / 2).toFixed(1), JSON.stringify(N), await p.evaluate(() => {
    const g = __sb.grid, l = g.critters.filter(c => c.k === window.__K && !c.gone), f = v => (v ?? 1).toFixed(2);
    return l.map(c => `${c.sex}${c.floater ? 'e' : ''}${c.young ? c.nest ? 'p' : 'j' : ''}${c.mate ? '+' : ''} ${f(c.vf)}/${f(c.ve)}/${f(c.vs)} r${f(c.rate ?? 0.5)}${c.twigs ? ` t${c.twigs}` : ''}${c.troop ? ` T${c.troop}` : ''}${c.lure ? ' L' : ''}${c.itch ? ` i${f(c.itch)}` : ''}${c.preg ? ' P' : ''}${c.eggs ? ` H${c.eggs.n}` : ''}${c.caught ? ` c${c.caught}` : ''}`).join(' | ') + ' murieron ' + JSON.stringify(window.__muertes) + ' ' + Object.entries(g.eth ?? {}).filter(([k]) => /guila|buho|buitre|murci|mon[oa]|tropa|loro|tucan|perezos|foca|osoPolar|osaPolar|ping/.test(k)).map(([k, v]) => `${k} ${v}`).join(', ');
  }));
}
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
