// ¿Cada carne se guarda con su nombre y llega a la boca? node herramientas/carnes.mjs REPO SEMILLA DIAS RAZA (RAZA: gente, orc, neander…; LLENO=1 le deja cinco carnes y madera en el depósito, para ver si las secan, asan, comen y cambian; FOTOS=carpeta saca la ficha del depósito y la de una persona)
// Suelta un pueblo sin fieras grandes cerca y con manadas alrededor, y anota qué carnes hubo en el depósito, colgadas, asadas y comidas, cuánta gente queda y cuánta hambre tiene. Con otra carpeta en REPO se compara con otra versión.
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const [RAIZ = '.', semilla = '11', dias = '2', raza = 'gente'] = process.argv.slice(2), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { try { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); const nav = await chromium.launch(), pag = await nav.newPage({ locale: 'es', viewport: { width: 1100, height: 900 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1 }), malo = []; pag.on('pageerror', e => malo.push(e.stack || String(e))); pag.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && malo.push(m.text()));
await pag.addInitScript(s => { localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed: s } } }; }, +semilla); await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await pag.evaluate(async raza => {
  const S = __sb, w = S.world, g = S.grid; S.clock.speed = 0; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; let best = null; S.simulate(1);
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * g.w + x + a])) n++; if (!best || n > best[0]) best = [n, x, y]; }
  for (const e of [...w.query('Species')]) if (['lion', 'bear', 'wolf'].includes(w.get(e, 'Species').id)) w.destroy(e);
  for (let i = 0; i < 14; i++) S.summon(best[1] + i % 3, best[2] + (i / 3 | 0), ['neander', 'gente'].includes(raza) ? null : raza);
  if (raza === 'neander') for (const e of [...w.query('Person')]) S.rewind(e);
  const { spawnAnimal } = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(7); let n = 0;
  for (let r = 9; r < 24 && n < 24; r++) for (let a = 0; a < 6.28 && n < 24; a += 0.35) { const x = Math.round(best[1] + Math.cos(a) * r), y = Math.round(best[2] + Math.sin(a) * r); if (g.passable(x, y) && rng() < 0.4) spawnAnimal(w, rng, ['cow', 'deer', 'sheep', 'boar', 'rabbit', 'pig'][n % 6], x, y, { sex: (n++ / 6 | 0) % 2 ? 'M' : 'F' }); }
  for (const e of [...w.query('Person')].slice(0, 6)) w.add(e, 'Spear', { uses: 18 });
  window.Q = { guardó: {}, asó: {}, colgó: {}, comió: {}, hambre: 0, nH: 0 };
  const old = globalThis.__sbMeal; globalThis.__sbMeal = (c, id, k, ...z) => { if (id === 'human') Q.comió[k] = (Q.comió[k] ?? 0) + 1; return old?.(c, id, k, ...z); };
}, raza);
const V879 = await pag.evaluate(() => import('/src/data/meats.js').then(() => true, () => false)), t0 = Date.now(); for (let k = 0; k < +dias * 12; k++) await pag.evaluate(lleno => {
  const S = __sb, w = S.world, M = /Meat$|Dry$|^d?meat$/;
  if (lleno && !Q.lleno) for (const v of [S.village, ...(S.village.rivals ?? [])]) { const I = v?.storage != null && w.get(v.storage, 'Inventory'); if (!I) continue; Q.lleno = true; Q.v = v; for (const k of ['cowMeat', 'pigMeat', 'deerMeat', 'rabbitMeat', 'sheepMeat']) I.items[k] = 25; I.items.wood = (I.items.wood ?? 0) + 30; }
  for (let i = 0; i < 15; i++) { S.simulate(20);
    for (const e of w.query('Structure')) { const I = w.get(e, 'Inventory')?.items ?? {}, st = w.get(e, 'Structure');
      for (const k in I) if (M.test(k) && I[k] > 0) Q.guardó[k] = Math.max(Q.guardó[k] ?? 0, Math.round(I[k] * 10) / 10);
      for (const k in st.cuts ?? {}) Q.asó[k] = Math.max(Q.asó[k] ?? 0, st.cuts[k]); if (st.meat > 0 && !st.cuts) Q.asó.meat = Math.max(Q.asó.meat ?? 0, st.meat);
      for (const p of st.hang ?? []) Q.colgó[p.k] = (Q.colgó[p.k] ?? 0) + 1; }
    for (const e of w.query('Person')) { Q.hambre += w.get(e, 'Needs')?.hunger ?? 0; Q.nH++; } }
}, !!process.env.LLENO && V879);
const r = await pag.evaluate(() => { const S = __sb, w = S.world, v = [S.village, ...(S.village.rivals ?? [])].find(v => v?.huntStats) ?? S.village, P = [...w.query('Person')];
  return { día: +(S.clock.tick / 3600).toFixed(2), gente: P.length, hambre: +(Q.hambre / Q.nH).toFixed(3), presas: v.huntStats?.kills ?? 0, cazó: v.huntStats?.meats ?? v.huntStats?.meat, ...Q, v: undefined, rack: v.rack, nH: undefined, hambre2: undefined, prefieren: P.map(e => w.get(e, 'Brain')?.taste).filter(Boolean).map(t => Object.entries(t.like).filter(([k]) => /Meat$/.test(k)).sort((a, b) => b[1] - a[1])[0]?.[0]).reduce((m, k) => { m[k] = (m[k] ?? 0) + 1; return m; }, {}) }; });
console.log(`isla ${semilla}, ${raza}, ${((Date.now() - t0) / 1000) | 0} s:`, JSON.stringify(r));
if (process.env.FOTOS) {
  const ids = await pag.evaluate(() => { const S = __sb, w = S.world, v = [S.village, ...(S.village.rivals ?? [])].find(v => v?.storage != null); return [v.storage, v.rack, ...[...w.query('Structure')].filter(e => w.get(e, 'Structure').cuts), [...w.query('Person')][0]].filter(e => e != null && w.has(e, 'Position')); });
  const toca = k => pag.evaluate(k => { const b = document.querySelector(`#panel .cdoors [data-tab="${k}"]`); if (!b) return false; const r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 9, clientY: r.y + 9 })); return true; }, k);
  for (const e of ids) for (const k of ['', 'comida', 'caza', 'cuelga', 'carnes', 'come']) { await pag.evaluate(e => { __sb.select(null); __sb.ficha(); __sb.select(e); __sb.ficha(); }, e); await pag.waitForTimeout(90); if (k && !await toca(k)) continue; await pag.waitForTimeout(90); await pag.locator('#panel').screenshot({ path: path.join(process.env.FOTOS, `carnes-${raza}-${e}${k && '-' + k}.png`) }).catch(() => {}); }
}
if (malo.length) console.log('ERRORES\n' + [...new Set(malo)].slice(0, 4).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
