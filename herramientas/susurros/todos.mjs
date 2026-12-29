// Le dice «Andá a un lugar» a uno de cada especie chica (aves, agua, insectos y las de tierra) y cuenta cómo le fue a cada uno, y si después sigue su vida.
//   node herramientas/susurros/todos.mjs [semilla] [pasos] [especies,separadas] [carpeta para fotos]
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(import.meta.url)('playwright'), [semilla = '2026', pasos = '1500', solo = '', fotos] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 2 }), malo = []; p.setDefaultTimeout(300000); p.on('pageerror', e => malo.push(e.stack ?? String(e)));
await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 40000 }).catch(e => { console.log(malo, String(e)); process.exit(1); });
console.log(await p.evaluate(solo => {
  const S = __sb, g = S.grid; S.clock.speed = 0; S.simulate(1300); const Q = window.Q = {}, quiere = solo ? new Set(solo.split(',')) : null, no = [];
  for (const c of [...g.critters, ...g.bugs]) {
    if (c.gone || c.young || Q[c.k] || quiere && !quiere.has(c.k) || c.k === 'ring' || c.k === 'coral') continue;
    const a = (c.e ?? 1) * 2.4, x = Math.max(3, Math.min(g.w - 4, Math.round(c.x + Math.cos(a) * 22))), y = Math.max(3, Math.min(g.h - 4, Math.round(c.y + Math.sin(a) * 22)));
    if (S.ideas && !S.ideas({ c }).some(i => i[0] === 'go')) { no.push(c.k); continue; }
    S.whisper({ c }, 'go', [x, y]); if (c.whisp) Q[c.k] = { c, x0: c.x, y0: c.y, x, y, max: 0, nan: 0, salto: 0 };
  }
  return Object.keys(Q).length + ' con el susurro; sin la idea: ' + [...new Set(no)].join(' ');
}, solo));
if (fotos) await mkdir(fotos, { recursive: true });
const paso = n => p.evaluate(n => { for (let k = 0; k < n; k++) { __sb.simulate(1); for (const q of Object.values(Q)) { const c = q.c; if (!Number.isFinite(c.x + c.y + (c.z ?? 0))) q.nan++; const d = Math.hypot(c.x - (q.px ?? c.x), c.y - (q.py ?? c.y)); if (d > q.salto) { q.salto = d; q.en = `${c.s} t${__sb.clock.tick} fin:${q.fin ?? '-'}`; } q.px = c.x; q.py = c.y; if (c.whisp?.done && !q.fin) { q.fin = c.whisp.end; q.a = __sb.clock.tick; q.lejos = Math.hypot(c.x - q.x, c.y - q.y); } if (q.fin) (q.luego ??= {})[c.s] = (q.luego[c.s] ?? 0) + 1; } } }, n);
let hechas = new Set();
for (let n = 0; n < +pasos; n += 50) { await paso(50); if (fotos) for (const k of await p.evaluate(() => Object.keys(Q).filter(k => Q[k].c.whisp?.yes && !Q[k].fin && !Q[k].c.gone))) { if (hechas.has(k)) continue; hechas.add(k); await p.evaluate(k => { const c = Q[k].c, cam = __sb.cam, B = ['whale', 'orca'].includes(k) ? 5 : 10; cam.z = B; cam.x = 320 - c.x * 6 * B; cam.y = 240 - (c.y - (c.z ?? 0) / 2) * 6 * B; }, k); await p.waitForTimeout(700); await p.screenshot({ path: path.join(fotos, `${k}.png`), clip: { x: 160, y: 120, width: 320, height: 240 } }); } }
console.log((await p.evaluate(() => Object.entries(Q).map(([k, q]) => `${k.padEnd(12)} ${q.c.gone ? 'MURIÓ (' + (q.c._H?.cause ?? '?') + ') ' : ''}${q.fin ?? 'en camino: ' + JSON.stringify({ s: q.c.s, yes: q.c.whisp?.yes, espera: q.c.whisp?.wait, pausa: q.c.whisp?.pause })} | faltan ${(q.lejos ?? Math.hypot(q.c.x - q.x, q.c.y - q.y)).toFixed(1)} de ${Math.hypot(q.x0 - q.x, q.y0 - q.y).toFixed(0)} | salto ${q.salto.toFixed(2)} ${q.salto > 0.3 ? q.en : ''}${q.nan ? ' NAN' : ''} | después ${JSON.stringify(q.luego ?? {})}`))).join('\n'));
await nav.close(); srv.close(); console.log(malo.length ? ['ERRORES', ...new Set(malo)].slice(0, 6) : 'Sin errores.');
