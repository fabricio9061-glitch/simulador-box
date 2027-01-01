// Las ofrendas (src/world/offerings.js): node herramientas/ofrendas.mjs [semilla] [días] [carpeta]
// PARTE=dias: a tres pueblos (uno te quiere, otro te teme, otro apenas cree) se les pide de a una cosa, y cuenta qué hizo cada uno. PARTE=ficha: capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/ofrendas', PARTE = process.env.PARTE ?? 'dias', [ANCHO, ALTO] = (process.env.TAM ?? '1280x800').split('x').map(Number);
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { if (!f.startsWith(RAIZ + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), malo = [], pag = await nav.newPage({ viewport: { width: ANCHO, height: ALTO }, locale: 'es', hasTouch: ANCHO < 700 });
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { performance.setResourceTimingBufferSize(3000); localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 45000 }).catch(() => { console.log('no abre', malo.join('\n')); process.exit(1); });
await pag.evaluate(async () => {
  const S = __sb, w = S.world, m = S.grid, W = m.w, H = m.h; S.clock.speed = 0; const ok = (x, y) => { for (let j = -4; j <= 4; j += 2) for (let i = -6; i <= 6; i += 2) if (!m.passable(x + i, y + j)) return false; return true; };
  const all = [], at = []; for (let y = 9; y < H - 9; y += 3) for (let x = 9; x < W - 9; x += 3) if (ok(x, y)) all.push([Math.hypot(x - W / 2, y - H / 2), x, y]); all.sort((a, b) => a[0] - b[0]); for (const [, x, y] of all) if (!at.some(q => Math.hypot(q[0] - x, q[1] - y) < 48)) at.push([x, y]);
  [[undefined, 10], ['orc', 7], ['elf', 7]].forEach(([r, n], k) => { if (at[k]) for (let i = 0; i < n; i++) S.summon(at[k][0] + i % 3, at[k][1] + (i / 3 | 0), r); });
  S.simulate(151); const url = n => performance.getEntriesByType('resource').map(r => r.name).find(q => q.includes(n)), P = await import(url('/world/prayers.js')), X = await import(url('/world/faith.js')), O = await import(url('/world/offerings.js')), Y = await import(url('/world/worship.js')), towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(v => v?.center), folk = v => [...w.query('Person', 'Health', 'Home', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
  window.Q = { towns, folk, w, P, X, O, Y, m };
  [[0.6, 0.6], [0.5, -0.6], [0.35, 0]].forEach(([c, view], k) => { const v = towns()[k]; if (v) for (const e of folk(v)) { const f = X.fe(w, e); if (e % 5) { f.d.you = c; f.view = view; } } });
});
const fin = async () => { console.log(malo.length ? `FALLA: ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'todo bien'); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0); };
if (PARTE === 'dias') {
  for (const k of (process.env.QUE ?? 'flowers,food,worth,animal').split(',')) {
    const t = Date.now(), r = await pag.evaluate(([k, dias]) => {
      const { towns, folk, w, O, X, Y, m } = Q, S = __sb, out = []; for (const v of towns()) { const inv = v.storage != null && w.get(v.storage, 'Inventory'); if (inv && !v.fed) { v.fed = 1; Object.assign(inv.items, { berries: 30, wheat: 10, bread: 6, hide: 2, gold: 2, meat: 5 }); } const a = O.askOffering(w, m, v, k, S.clock.tick); out.push(`${v.faction?.name ?? 'el primero'} (${folk(v).length}): ${a.text}`); }
      for (let i = 0; i < 36 * dias; i++) { S.simulate(100); for (const v of towns()) { const a = Y.altarFor(w, v, 'you'); if (a != null) (Q.seen ??= {})[v.id ?? 0] = JSON.stringify([w.get(a, 'Structure').lv, w.get(a, 'Structure').gifts.map(g => g.k), w.get(a, 'Structure').kept]); } for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Offer') { Q.jobs ??= {}; Q.jobs[j.label] = (Q.jobs[j.label] ?? 0) + 1; } } if (i > 18 && towns().every(v => !v.want)) break; }
      for (const v of towns()) { out.push(`  ${v.faction?.name ?? 'el primero'}: ${JSON.stringify(v.wanted)} altar ${Q.seen?.[v.id ?? 0]}`); const c = {}; for (const e of folk(v)) { const g = X.feOf(w, e)?.give; if (g && g.at === (v.want ?? v.wanted)?.at) { const q = `${g.how} ${g.why ?? ''} ${g.done ? 'dejó ' + O.giftText(g) : ''}`; c[q] = (c[q] ?? 0) + 1; } } out.push('    ' + JSON.stringify(c)); }
      return [out, Q.jobs, Math.round(S.clock.tick / 36) / 100];
    }, [k, dias]); console.log(`== ${k} (${Math.round((Date.now() - t) / 1000)} s, día ${r[2]})\n${r[0].join('\n')}\n${JSON.stringify(r[1])}`);
  }
  await fin();
}
const foto = n => pag.screenshot({ path: path.join(salida, `${n}-${ANCHO}.png`) }), cubre = async n => { const r = await pag.evaluate(() => { const p = document.getElementById('panel'); return [...p.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(e).overflowX)).length; }); if (r) malo.push(`${n}: ${r} cosas cortadas`); };
await pag.evaluate(() => { __sb.select(null, { k: 'topic', t: 'pray', id: 0 }); __sb.ficha(); }); await pag.waitForTimeout(700); await foto('pedir'); await cubre('pedir');
await pag.locator('[data-tab="w-flowers"]').click(); await pag.waitForTimeout(400); await foto('flores'); await cubre('flores'); await pag.locator('[data-want]').click(); await pag.waitForTimeout(400);
// Un altar hecho, y a mirar cómo llevan las cosas.
await pag.evaluate(() => { const { towns, folk, w, X, Y, m } = Q, v = towns()[0], t = __sb.clock.tick, e = folk(v)[0]; X.fe(w, e).d.you = 0.7; const a = Y.startAltar(w, m, v, e, t); w.get(a, 'Structure').lv = 2; window.ALT = a; });
for (let i = 0; i < 90; i++) { const ok = await pag.evaluate(() => { __sb.simulate(20); const c = Q.folk(Q.towns()[0]).find(e => Q.w.get(e, 'Brain').job?.type === 'Offer' && Q.w.get(e, 'Brain').job.load); if (c != null) { __sb.select(c); return true; } return false; }); if (ok) break; }
await pag.evaluate(() => { __sb.ficha(); }); await pag.waitForTimeout(700); await foto('lleva');
await pag.evaluate(() => { __sb.simulate(700); __sb.select(ALT); __sb.ficha(); }); await pag.waitForTimeout(700); await foto('altar'); await pag.evaluate(() => { __sb.select(null, { k: 'topic', t: 'pray', id: 0 }); __sb.ficha(); }); await pag.waitForTimeout(500); await foto('como'); await cubre('como'); await fin();
