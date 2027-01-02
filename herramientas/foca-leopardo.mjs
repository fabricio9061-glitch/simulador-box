// La foca leopardo: qué hace, qué come, cuántos pingüinos y focas quedan, y si dudan al verla.  node herramientas/foca-leopardo.mjs [semilla] [días] [carpeta]
// SIN=1: la misma isla sin ellas, para comparar. MAS=n: suelta n de más. RAIZ=otra carpeta: mide otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '2', dir = '/tmp/foca-leopardo'] = process.argv.slice(2), { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; localStorage.setItem('simuladorbox.shaders', '0'); const raf = window.requestAnimationFrame.bind(window), cola = []; window.__quieto = false; window.requestAnimationFrame = f => window.__quieto ? cola.push(f) : raf(f); window.__mirar = () => { window.__quieto = false; cola.splice(0).forEach(f => raf(f)); }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(({ sin, mas }) => {
  const S = __sb, g = S.grid; S.clock.speed = 0; S.simulate(1);
  if (sin) for (const c of g.critters) if (c.k === 'leopard') c.gone = true; if (sin) g.critterState.leopardIn = 1e9;
  const l = g.critters.find(c => c.k === 'leopard'); window.__mas = mas; if (mas && l) return import('/src/world/critters.js').then(M => { for (let k = 0; k < mas; k++) M.releaseHunter(g, 'leopard', l.x - 0.5, l.y - 0.5, Math.random, S.world); });
}, { sin: !!process.env.SIN, mas: +(process.env.MAS ?? 0) });
await p.evaluate(() => { const was = globalThis.__sbDeath, D = window.__muertes = {}; globalThis.__sbDeath = (c, why) => { if (['penguin', 'seal', 'leopard'].includes(c.k)) { const k = `${c.k}${c.young ? ' joven' : ''}: ${why}`; D[k] = (D[k] ?? 0) + 1; } was?.(c, why); }; });
const FOTOS = { acecha: "o.s === 'lurk'", persigue: "o.s === 'hunt'", come: "o.s === 'eat'", descansa: "o.s === 'rest'", nada: "o.s === 'swim' && !o.go && !o.under" }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { __mirar(); const c = __sb.cam, e = document.querySelector('.stage'), k = __sb.grid.critters.find(o => o.k === 'leopard' && !o.gone && eval(s)); __sb.select(null); c.z = 16; c.x = e.clientWidth / 2 - k.x * 6 * 16; c.y = e.clientHeight / 2 - k.y * 6 * 16; }, sel); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}.png`, clip: { x: 240, y: 100, width: 800, height: 560 } }); await p.evaluate(() => { window.__quieto = true; }); };
await p.evaluate(() => { window.__quieto = true; });
for (let i = 0; i < +dias * 2; i++) {
  const N = {};
  for (let j = 0; j < 90; j++) {
    const l = await p.evaluate(() => { const S = __sb, N = {}; S.simulate(20); for (const c of S.grid.critters) if (c.k === 'leopard' && !c.gone) { const k = c.s === 'swim' ? c.go === 'post' ? 'va al puesto' : c.fish ? c.fish.k === 'krill' ? 'kril' : 'pez' : c.nap ? 'flota' : c.trip ? 'viaja' : c.want ?? 'nada' : c.s; N[k] = (N[k] ?? 0) + 1; } return N; });
    for (const [k, v] of Object.entries(l)) N[k] = (N[k] ?? 0) + v;
    for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => __sb.grid.critters.some(o => o.k === 'leopard' && !o.gone && eval(s)), s)) { hechas.add(n); await foto(n, s); }
  }
  console.log(((i + 1) / 2).toFixed(1), JSON.stringify(N), await p.evaluate(() => { const g = __sb.grid, e = g.eth ?? {}, n = k => g.critters.filter(c => c.k === k && !c.gone).length, h = k => { const l = g.critters.filter(c => c.k === k && !c.gone).map(c => c.vf ?? 1); return l.length ? `${Math.min(...l).toFixed(2)}~${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2)}` : '-'; }; return g.critters.filter(c => c.k === 'leopard' && !c.gone).map(c => `${c.sex}${c.young ? 'c' : ''}:${(c.vf ?? 1).toFixed(2)}${c.preg != null ? '/preñada' : ''}@${c.x.toFixed(0)},${c.y.toFixed(0)}`).join(' ') + ` | pingüinos ${n('penguin')} (${h('penguin')}) focas ${n('seal')} (${h('seal')}) orcas ${n('orca')} | ${JSON.stringify(window.__muertes)} ${Object.entries(e).filter(([k]) => /^leopardo|^pinguinoNace|^focaPare/.test(k)).map(([k, v]) => `${k} ${v}`).join(', ')}`; }));
}
if (malo.length) console.log('ERRORES', malo.length, malo.slice(0, 3).join('\n').slice(0, 2500)); await nav.close(); srv.close();
