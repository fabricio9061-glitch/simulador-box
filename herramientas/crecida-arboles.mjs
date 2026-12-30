// Los árboles que se lleva la crecida, ¿vuelven?: node herramientas/crecida-arboles.mjs SEMILLA CARPETA [DIAS]
// Junta dos lagos a la fuerza (lluvia y lagos llenos), cuenta lo que se llevó el agua y sigue DIAS (8) días de árboles, sin el resto del mundo.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sem = +(process.argv[2] ?? 2026), dir = process.argv[3] ?? '/tmp/crecida', dias = +(process.argv[4] ?? 8), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(dir, { recursive: true }); const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 800, height: 560 }, locale: 'es' }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e)));
await pag.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, sem); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
console.log(await pag.evaluate(async () => {
  const S = __sb, g = S.grid, V = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)[0]; S.clock.speed = 0; window.A = await import('/src/world/trees.js' + V); window.antes = Uint8Array.from(g.tree, (t, i) => t ? 1 : 0);
  let k = 0; for (; k < 120 && !(g.rills ?? []).some(r => r.w > 0.95); k++) { g.weather = 'rain'; g.soak = 1; for (const L of g.lakes) if (!L.sea) L.level = 99; S.simulate(20); }
  window.perdidos = (g.swept ?? []).map(o => o[0]); const m = perdidos.length ? perdidos : (g.rills?.[0]?.path ?? [0]); const c = m[m.length >> 1]; window.medio = [c % g.w, (c / g.w) | 0];
  g.weather = 'clear'; g.soak = 0; return JSON.stringify({ pasos: k * 20, cauces: g.rills?.length, seLlevo: perdidos.length, enPie: perdidos.filter(i => g.tree[i]).length });
}));
const foto = async n => { await pag.evaluate(() => { const c = __sb.cam, s = document.querySelector('.stage'); document.querySelector('#toast').hidden = true; c.z = 5; c.x = s.clientWidth / 2 - medio[0] * 30; c.y = s.clientHeight / 2 - medio[1] * 30; }); await pag.waitForTimeout(1500); await pag.screenshot({ path: `${dir}/${sem}-${n}.png` }); };
await foto('crecida');
for (let i = 0; i < 40; i++) await pag.evaluate(() => { __sb.grid.weather = 'clear'; __sb.grid.soak = 0; __sb.simulate(50); }); await foto('seco');
console.log(await pag.evaluate(dias => {                                    // solo los árboles, medio día por vuelta
  const g = __sb.grid, L = []; let t = Math.ceil(__sb.clock.tick / 1800) * 1800; window.fin = t; g.brook = null; g.rills = [];
  for (let k = 0; k < dias * 2; k++, t += 1800) { A.treeSystem(g, t); L.push(`${(k + 1) / 2}: ${perdidos.filter(i => g.tree[i]).length} en pie, ${perdidos.filter(i => g.treeCutUntil[i] > t).length} brotes, ${g.swept.length} esperan`); }
  return L.join('\n') + '\nmismo tipo: ' + perdidos.filter(i => g.tree[i] && antes[i]).length;
}, dias)); await foto('despues');
console.log(malo.length ? 'ERRORES\n' + malo.join('\n').slice(0, 2000) : 'sin errores'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
