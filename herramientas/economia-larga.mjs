// La economía sin ayuda: tres pueblos fundados de cero que eligen todo solos. node herramientas/economia-larga.mjs [semilla] [días]
// Cada dos días dice qué sistema tienen, cuánta gente, si hay monedas y tiendas (con ventas) y cuántos viajes de comercio hubo. RAZA=dwarf cambia la raza, GENTE=16 pone más por pueblo, FORMA=market les pone el mercado de entrada.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/economia', FORMA = process.env.FORMA ?? null, RAZA = process.env.RAZA ?? 'human', GENTE = +(process.env.GENTE ?? 9);
const VER = (await readFile(path.join(RAIZ, 'index.html'), 'utf8')).match(/main\.js\?v=(\d+)/)[1];
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text() + ' ' + (m.location().url ?? '')));
await pag.addInitScript(() => { performance.setResourceTimingBufferSize(4000); window.NULOS = []; setInterval(() => { for (const q of document.querySelectorAll('img[src="null"]')) NULOS.push(q.parentElement?.outerHTML.slice(0, 300)); }, 50); });
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(([forma, raza, gente]) => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = [], at = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);
  for (let k = 0; k < Math.min(3, at.length); k++) for (let i = 0; i < gente; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), raza === 'human' ? undefined : raza);
  const towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  S.simulate(151); if (forma) { for (const v of towns()) { v.econ = { k: forma, at: S.clock.tick, by: 'talk', n: 5, of: 9 }; v.own = {}; v.econDay = 0; } }
  window.Q = { towns, folk, w, tot: { n: 0, gifts: 0, thefts: 0 } };
}, [FORMA, RAZA, GENTE]);
await pag.evaluate(() => { Q.v = {}; Q.vistos = new Set(); Q.hitos = []; });
for (let d = 1; d <= dias; d++) {
  const t0 = Date.now(), r = await pag.evaluate(([d]) => {
    const { towns, folk, w } = Q; for (let i = 0; i < 36; i++) { __sb.simulate(100);
      for (const v of towns()) { const n = v.faction?.name ?? 'Valdoro', c = Q.v[n] ??= { sale: 0, trato: 0, reparte: 0, envio: 0, abre: 0, cierra: 0, ventas: 0 }; for (const q of v.log ?? []) { const k = n + q.day + q.text; if (Q.vistos.has(k)) continue; Q.vistos.add(k); const x = q.text; if (/a comerciar con/.test(x)) c.sale++; else if (/, de .* cambió /.test(x)) c.trato++; else if (/repartió lo que/.test(x)) c.reparte++; if (/tienda/i.test(x)) { if (/cerr/.test(x)) c.cierra++; else c.abre++; } if (/moneda|tienda|comerciar|cambió|repartió|trueque|mercado|comparten|impuesto/i.test(x)) Q.hitos.push(`día ${q.day} ${n}: ${x}`); } } }
    if (d % 2) return null;
    return towns().map(v => { const n = v.faction?.name ?? 'Valdoro', L = folk(v), st = w.get(v.storage, 'Inventory')?.items ?? {}, own = Object.values(v.own ?? {}); return `  ${n} [${v.polity?.k}/${v.econ?.k}] gente ${L.length} guardado ${Object.values(st).reduce((a, b) => a + b, 0)} (con dueño ${own.reduce((a, o) => a + Object.values(o.g).reduce((x, y) => x + y, 0), 0)}) oro ${st.gold ?? 0} monedas ${v.coin ? `sí, hechas ${v.coin.made}` : 'no'} tiendas ${(v.shops ?? []).map(t => w.get(t, 'Structure')?.sales ?? 0).join(',') || 'no'} puesto ${(v.stalls ?? v.stall) ? 'sí' : 'no'} conoce ${Object.keys(v.trade?.known ?? v.known ?? {}).length} ${JSON.stringify(Q.v[n])}`; });
  }, [d]);
  if (r) console.log(`día ${d} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${r.join('\n')}`);
}
console.log('HITOS\n' + (await pag.evaluate(() => Q.hitos.join('\n')))); console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
