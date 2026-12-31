// El oso hormiguero decide: qué hace, cuánto come, si se cruzan, crían y cómo quedan los hormigueros.  node herramientas/hormigueros.mjs [semilla] [días] [carpeta de fotos]
// MAS=4: suelta esos de más. RAIZ=otra carpeta: mide otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3', dir = '/tmp/hormigueros'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(async n => { const S = __sb, g = S.grid; S.clock.speed = 0; const o = g.critters.filter(c => c.k === 'anteater' && !c.young); if (n && o.length) { const { newAnteater } = await import('/src/world/critters.js'); for (let k = 0; k < n; k++) g.critters.push(newAnteater(g, Math.random, o[0].x + k % 3 - 1, o[0].y, { sex: k % 2 ? 'F' : 'M', born: S.clock.tick - 3600 * 12 })); } }, +(process.env.MAS ?? 0));
const FOTOS = { planta: "o.s === 'rear'", sigue: "o.want === 'Court' && o.stayE != null && __sb.clock.tick < o.stayTo", duerme: "o.s === 'sleep'", come: "o.s === 'dig'" }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { const c = __sb.cam, e = document.querySelector('.stage'), k = __sb.grid.critters.find(o => o.k === 'anteater' && !o.gone && !o.young && eval(s)); __sb.select(null); c.z = 14; c.x = e.clientWidth / 2 - k.x * 6 * 14; c.y = e.clientHeight / 2 - k.y * 6 * 14; }, sel); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${n}.png` }); };
for (let i = 0; i < +dias * 2; i++) {
  const N = {};
  for (let j = 0; j < 45; j++) {                                          // cada tanto mira si hay algo para la foto
    const l = await p.evaluate(() => { const S = __sb, N = {}; for (let i = 0; i < 40; i += 10) { S.simulate(10); for (const c of S.grid.critters) if (c.k === 'anteater' && !c.gone && !c.young) { const k = c.s === 'walk' ? c.want ?? 'walk' : c.s; N[k] = (N[k] ?? 0) + 1; } } return N; });
    for (const [k, v] of Object.entries(l)) N[k] = (N[k] ?? 0) + v;
    for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => __sb.grid.critters.some(o => o.k === 'anteater' && !o.gone && !o.young && eval(s)), s)) { hechas.add(n); await foto(n, s); }
  }
  console.log(((i + 1) / 2).toFixed(1), JSON.stringify(N), await p.evaluate(() => { const g = __sb.grid, e = g.eth ?? {}; return g.critters.filter(c => c.k === 'anteater' && !c.gone).map(c => `${c.sex}${c.young ? 'c' : ''}:${(c.vf ?? 1).toFixed(2)}/${(c.vs ?? 1).toFixed(2)}/${c.s}${c.owl ? '/noct' : ''}${c.preg != null ? '/preñada' : ''}`).join(' ') + ` | nidos ${g.anthills.filter(a => !a.dead).length} hormigas ${g.anthills.reduce((a, h) => a + (h.dead ? 0 : h.ants), 0)} | ${Object.entries(e).filter(([k]) => k.startsWith('hormiguero')).map(q => q.join(' ')).join(', ')}`; }));
}
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
