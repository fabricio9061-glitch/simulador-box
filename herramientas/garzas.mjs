// La garza decide: cuánto hace cada cosa, cómo le va.  node herramientas/garzas.mjs [semilla] [días] [carpeta de fotos]
// MAS=4: suelta esas de más. HORAS=1: una línea cada dos horas (si no, dos por día).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [seed = '2026', dias = '3', dir = '/tmp/garzas'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } }), malo = []; p.on('pageerror', e => malo.push(String(e.stack))); p.on('console', m => m.type() === 'error' && malo.push(m.text()));
await p.addInitScript(s => { localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed: s } } }; }, +seed);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(async n => { __sb.clock.speed = 0; if (!n) return; const g = __sb.grid, { releaseHeron } = await import('/src/world/herons.js'); for (let k = 0; k < n; k++) releaseHeron(g, g.critters, g.w / 2, g.h / 2, Math.random, __sb.clock.tick); }, +(process.env.MAS ?? 0));
const FOTOS = { llama: 'o.wooing', ramita: 'o.twig', empolla: 'o.sit' }, hechas = new Set();
const foto = async (n, sel) => { await p.evaluate(s => { const c = __sb.cam, e = document.querySelector('.stage'), k = __sb.grid.critters.find(o => o.k === 'heron' && !o.gone && eval(s)); __sb.select(null); c.z = 14; c.x = e.clientWidth / 2 - k.x * 6 * 14; c.y = e.clientHeight / 2 - (k.y - (k.z ?? 0)) * 6 * 14; }, sel); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${n}.png` }); };
for (let i = 0; i < +dias * (process.env.HORAS ? 12 : 2); i++) {
  console.log(((i + 1) / (process.env.HORAS ? 12 : 2)).toFixed(2), await p.evaluate(n => {
    const S = __sb, g = S.grid, N = {};
    for (let i = 0; i < n; i += 10) { S.simulate(10); for (const c of g.critters) if (c.k === 'heron' && !c.gone && !c.nest) { const k = `${c.want ?? c.s}`; N[k] = (N[k] ?? 0) + 1; } }
    const e = g.eth ?? {}; return `h${(S.clock.tick % 3600 / 150).toFixed(0)} ${JSON.stringify(N)} ${g.critters.filter(c => c.k === 'heron' && !c.gone).map(c => `${c.sex}${c.young ? c.nest ? 'p' : 'j' : ''}:${(c.vf ?? 1).toFixed(2)}/${c.s}/L${c.L}${c.twigs ? ` r${c.twigs}` : ''}${c.eggs ? ` h${c.eggs.n}(${Math.round(c.eggs.cold ?? 0)})` : ''}`).join(' ')} presas:${g.lakes.map(L => g.critters.filter(c => !c.gone && c.L === L.id && ['frog', 'tadpole', 'pfish'].includes(c.k)).length).join(',')} no:${e.garzaNo ?? 0} pareja:${e.garzaPareja ?? 0} releva:${e.garzaRelevo ?? 0} echa:${e.garzaEcha ?? 0} pesca:${e.garzaPesca ?? 0}/${e.garzaTira ?? 0} nido:${e.comidaAlNido ?? 0}`;
  }, process.env.HORAS ? 300 : 1800));
  for (const [n, s] of Object.entries(FOTOS)) if (!hechas.has(n) && await p.evaluate(s => __sb.grid.critters.some(o => o.k === 'heron' && !o.gone && eval(s)), s)) { hechas.add(n); await foto(n, s); }
}
console.log(await p.evaluate(() => JSON.stringify([...__sb.grid.critters.filter(c => c.k === 'heron').map(c => [c.sex, c.waters, c.when, c.why])])));
if (malo.length) console.log('ERRORES', malo.slice(0, 3).join('\n').slice(0, 2000)); await nav.close(); srv.close();
