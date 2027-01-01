// Ficha «Recursos» y fila «Lleva» con lo que la gente junta sola: juega unos días y compara lo que dicen con una cuenta aparte de cada almacén y cada bolsa.
//   node herramientas/recursos.mjs [semilla] [días] [carpeta] [human:24,orc:14]     avisa de errores, cuentas que no dan, cosas sin nombre y textos rotos; deja capturas
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '3', sale = '/tmp/recursos', grupos = 'human:24,orc:14'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, malo = new Map(), mal = (k, d = '') => malo.set(k, malo.get(k) ?? d);
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => mal(`error: ${String(e.stack ?? e).slice(0, 400)}`));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(gs => {
  const S = __sb, g = S.grid, c = [], out = []; S.clock.speed = 0;
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * g.w + x + a])) n++; if (n > 90) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); for (const min of [45, 30, 20]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
  out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 6 - 3, y + (i / 6 | 0) - 2, r === 'human' ? undefined : r); });
}, grupos.split(','));
// Lo que dice la ficha contra una cuenta hecha aparte, directo de los almacenes y las bolsas.
const cuenta = () => p.evaluate(async () => {
  const S = __sb, w = S.world, v = s => `?v=${document.querySelector('script[src*="main.js"]')?.src.split('?v=')[1] ?? ''}`, [G, { ITEM_NAMES }, { realmId }, { allTowns }] = await Promise.all([`/src/world/goods.js${v()}`, '/src/world/build.js', `/src/world/realm.js${v()}`, `/src/world/census.js${v()}`].map(f => import(f)));
  const malo = [], rooms = []; if (!S.village) return { malo: ['no hay pueblo'], rooms };
  const towns = allTowns(w, S.grid, S.village), all = {}, mine = {}, ids = new Set(towns.map(t => t.id));
  for (const e of w.query('Structure', 'Inventory')) { const s = w.get(e, 'Structure'); for (const [k, n] of Object.entries(w.get(e, 'Inventory').items)) if (n > 0) { if (!ITEM_NAMES[k]) malo.push(`sin nombre: ${k}`); if (n % 1) malo.push(`no es entero: ${k} ${n} en ${s.name}`); if (ids.has(s.village ?? 0)) all[k] = (all[k] ?? 0) + n; } }
  let gente = 0, llevan = 0; const cosas = {}, puesto = {};
  for (const t of towns) for (const e of t.people) { gente++; const B = G.carriedBy(w, e), W = G.wornBy(w, e); if (B.n || W.length) llevan++; for (const k in B.items) { if (!ITEM_NAMES[k]) malo.push(`sin nombre, encima: ${k}`); cosas[k] = (cosas[k] ?? 0) + B.items[k]; } for (const q of W) { puesto[q[1]] = (puesto[q[1]] ?? 0) + 1; if (/undefined|NaN/.test(q.join())) malo.push(`roto: ${q.join()}`); } }
  for (const r of new Set(towns.map(t => realmId(t.v)))) { const R = G.realmGoods(w, S.grid, S.village, r); rooms.push({ name: R.name, n: R.n, towns: R.towns.length, items: R.items, lacks: R.lacks.map(l => l[1]) }); for (const k in R.items) { mine[k] = (mine[k] ?? 0) + R.items[k]; const c = R.common(k); if (c && (c.free < 0 || c.free > c.all)) malo.push(`de quién es ${k}: ${c.free} de ${c.all}`); } }
  let colgado = 0; for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.kind === 'rack' && ids.has(s.village ?? 0)) colgado++; }
  for (const k of new Set([...Object.keys(all), ...Object.keys(mine)])) if ((all[k] ?? 0) > (mine[k] ?? 0) || (!colgado && all[k] !== mine[k])) malo.push(`no da: ${k}, hay ${all[k] ?? 0} y dice ${mine[k] ?? 0}`);
  return { malo, rooms, gente, llevan, cosas, puesto, dia: +(S.clock.tick / 3600).toFixed(2) };
});
const t0 = Date.now(), roto = async d => { if (/undefined|NaN|null|\[object/.test(await p.locator('#panel').innerText())) mal(`${d}: dice algo roto`); if (await p.evaluate(() => { const e = document.getElementById('panel'); return e.scrollWidth > e.clientWidth + 1; })) mal(`${d}: se sale a lo ancho`); };
const toca = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 12, clientY: r.y + r.height / 2 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); if (b.isConnected) { b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); } return true; }, s);
const fichas = async d => {                                              // abre la ficha de cada reino, la página de cada cosa y la bolsa de varios
  for (const r of await p.evaluate(() => [__sb.village, ...(__sb.village.rivals ?? []), ...(__sb.village.colonies ?? [])].filter((v, i, L) => v?.center && L.indexOf(v) === i).map(v => v.id ?? 0))) {
    await p.evaluate(id => __sb.town(id), r); await p.waitForTimeout(80); await toca('#panel [data-tab="guarda"], #panel [data-tab="store"]'); if (!await toca('#panel [data-goods]')) { mal(`pueblo ${r}: no está el botón de recursos`); continue; } await p.waitForTimeout(80); await roto(`recursos ${r}`);
    await p.locator('#panel').screenshot({ path: path.join(sale, `${semilla}-d${d}-reino${r}.png`) });
    const ks = await p.evaluate(() => [...document.querySelectorAll('#panel .gcell[data-tab]')].map(b => b.dataset.tab));
    for (const [i, k] of ks.entries()) { await toca(`#panel [data-tab="${k}"]`); if (!await p.locator('#panel .cback').count()) mal(`no abre ${k}`); await roto(k); if (i < 2) await p.locator('#panel').screenshot({ path: path.join(sale, `${semilla}-d${d}-reino${r}-${k}.png`) }); await toca('#panel .cback'); }
  }
  const L = await p.evaluate(() => { const w = __sb.world, q = e => Object.values(w.get(e, 'Inventory').items).filter(n => n > 0).length + ['Tool', 'Spear', 'Rod', 'Basket', 'Coat'].filter(c => w.has(e, c)).length; return [...w.query('Person', 'Inventory', 'Home')].filter(e => !w.has(e, 'Carcass')).sort((a, b) => q(b) - q(a)).slice(0, 10); });
  for (const [i, e] of L.entries()) { await p.evaluate(e => __sb.select(e), e); if (!await p.waitForSelector('#panel .cbag', { timeout: 4000 }).catch(() => null)) { mal(`sin la fila «Lleva»: ${(await p.locator('#panel').innerText()).replace(/\s+/g, ' ').slice(0, 160)}`); continue; } await roto('ficha'); if (!i) await p.locator('#panel').screenshot({ path: path.join(sale, `${semilla}-d${d}-persona.png`) }); await toca('#panel .cbag'); if (!await p.locator('#panel .csheet').count()) mal('la bolsa no abre'); await p.waitForTimeout(40); await roto('bolsa'); if (i < 2) await p.locator('#panel').screenshot({ path: path.join(sale, `${semilla}-d${d}-bolsa${i}.png`) }); }
  await p.evaluate(() => __sb.select(null));
};
for (let d = 1; d <= +dias; d++) {
  for (let k = 0; k < 36; k++) { await p.evaluate(() => __sb.simulate(100)); if (k % 6 === 5) { const r = await cuenta(); for (const m of r.malo) mal(m, `día ${r.dia}`); if (k === 35) console.log(semilla, `${(Date.now() - t0) / 1000 | 0}s`, JSON.stringify(r)); } }
  await fichas(d);
}
await nav.close(); srv.close(); console.log(malo.size ? 'Para mirar:\n' + [...malo].map(m => m.join('  ')).join('\n') : 'Todo bien'); process.exit(malo.size ? 1 : 0);
