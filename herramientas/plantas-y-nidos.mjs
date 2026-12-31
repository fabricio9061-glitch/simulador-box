// Prueba lo que se pone y se saca desde Terreno además de árboles y piedras (world/nature-small.js): plantas chicas, nenúfares, hormigueros, termiteros,
// panales, madrigueras y oseras. node herramientas/plantas-y-nidos.mjs [semilla] [días] [carpeta de las capturas]. CELULAR=1, con pantalla de celular.
// PARTE=plantas o PARTE=casas hace solo eso: se pueden correr a la vez.
// Con el menú de verdad: pone uno de cada uno en su tierra, los saca, mira que los que vivían adentro salgan vivos, guarda y abre, y deja correr los días para ver
// quién ocupa las casas vacías y si las colonias sin nido encuentran otro.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 2026), dias = +(process.argv[3] ?? 2), salida = process.argv[4] ?? '/tmp/plantas-y-nidos';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const cel = !!process.env.CELULAR, nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 844 } : { width: 1200, height: 860 }, isMobile: cel, hasTouch: cel, deviceScaleFactor: cel ? 2 : 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const mirar = (x, y, z = cel ? 3 : 6) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.45 - y * 6 * z; }, [x, y, z]);
const punto = (x, y) => pag.evaluate(([x, y]) => { const c = __sb.cam, r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + c.x + (x + 0.5) * 6 * c.z, r.top + c.y + (y + 0.55) * 6 * c.z]; }, [x, y]);
const elegir = id => pag.evaluate(id => { const b = () => document.querySelector(`[data-t="${id}"]`); if (!b()) document.querySelector('[data-c="terrain"]').click(); if (b().getAttribute('aria-pressed') !== 'true') b().click(); }, id);
const tocar = async (x, y) => { const [a, b] = await punto(x, y); if (cel) await pag.touchscreen.tap(a, b); else { await pag.mouse.move(a, b); await pag.mouse.down(); await pag.mouse.up(); } await pag.waitForTimeout(150); };
const pincel = async n => { for (let k = 0; k < 6; k++) { if (await pag.evaluate(() => +document.querySelector('[data-brush]').getAttribute('aria-label').match(/\d+/)[0]) === n) return; await pag.evaluate(() => document.querySelector('[data-brush]').click()); } };
const foto = async n => { await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const cartel = () => pag.evaluate(() => [...document.querySelectorAll('[id*=toast],[class*=toast]')].map(e => e.textContent).join(' ').trim());
const encimado = () => pag.evaluate(() => { const o = __sb.overlaps(); return Object.fromEntries(Object.entries(o).filter(([, l]) => l.length).map(([k, l]) => [k, l.slice(0, 3).join(' ')])); });
const HERB = { cotton: 1, chamomile: 2, mint: 3, aloe: 4, nopal: 5, barrel: 6 };
await pag.evaluate(() => { __sb.clock.speed = 0; });
// Un claro del bioma pedido (o de cualquiera donde vaya esa planta), lo más despejado posible.
const claro = (bios, r = 4, h = 0) => pag.evaluate(async ([bios, r, h]) => { const { canHerb } = await import(location.origin + '/src/world/no-overlap.js'); const g = __sb.grid, W = g.w; let at = null, bd = 1e9;
  for (let y = 12; y < g.h - 12; y++) for (let x = 12; x < W - 12; x++) { let m = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = (y + b) * W + x + a; if (!bios.includes(g.map.bio[i]) || g.blocked[i] || g.lakeId[i] >= 0 || !g.terrainPassable(x + a, y + b)) m += 3; else if (g.tree[i] || g.treeCutUntil[i] || g.ore[i] || g.herb[i] || g.bush[i] || g.brook?.[i]) m++; } for (const l of [g.burrows, g.anthills, g.bearDens]) for (const o of l ?? []) if (Math.hypot(o.x - x, o.y - y) < 7) m += 20; if (m < bd && (!h || canHerb(g, y * W + x, h))) { bd = m; at = [x, y]; } } return at && [...at, bd]; }, [bios, r, h]);
const suelta = (id, x, y) => pag.evaluate(async ([id, x, y]) => { const { spawnAnimal } = await import(location.origin + '/src/entities/spawn.js'), { makeRng } = await import(location.origin + '/src/core/rng.js'); return spawnAnimal(__sb.world, makeRng(x * 991 + y), id, x, y, { ageFrac: 0.3 }); }, [id, x, y]);
const { B } = await import(new URL('../src/world/biomes.js', import.meta.url)), { PLANTS } = await import(new URL('../src/data/harvest.js', import.meta.url));
const parte = process.env.PARTE;
// ---- plantas ----
if (parte !== 'casas') {
await pag.evaluate(() => 0); const arena = await claro([B.meadow, B.savanna], 5); await mirar(...arena); await elegir('desert'); await foto('0-menu'); await pincel(5); await tocar(...arena); await pag.waitForTimeout(400);
for (const [id, bios] of [['nopal', [B.desert]], ['barrel', [B.desert]], ['aloe', [B.meadow]], ['cotton', [B.meadow]], ['chamomile', [B.meadow]], ['mint', [B.forest, B.meadow]], ['bush', [B.meadow, B.forest]]]) {
  const [x, y] = await claro(bios, 2, HERB[id] ?? 1), leer = () => pag.evaluate(([x, y, h]) => { const g = __sb.grid, l = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = (y + b) * g.w + x + a; if (h ? g.herb[i] === h : g.bush[i]) l.push([x + a, y + b, h ? g.fruit[i] : g.berries[i]]); } return l; }, [x, y, HERB[id]]);
  await mirar(x, y); const a0 = await leer(); await elegir('put_' + id); await tocar(x, y); const a1 = await leer(), n = a1.find(p => !a0.some(q => q[0] === p[0] && q[1] === p[1]));
  ver(!!n && n[2] > 0, `pone ${id} con fruta`, `${JSON.stringify(n)} ${n ? '' : await cartel()}`); if (!n) continue; if (id === 'nopal' || id === 'bush') await foto('1-' + id);
  await elegir(id === 'bush' ? 'cut_bush' : 'cut_herb'); await pincel(1); await tocar(n[0], n[1]); ver((await leer()).length === a0.length, `saca ${id}`);
}
{ const [x, y] = await claro([B.desert], 2); await mirar(x, y); await elegir('cut_herb'); await pincel(5); await tocar(x, y); const n = () => pag.evaluate(([x, y]) => { const g = __sb.grid; let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) n += g.herb[(y + b) * g.w + x + a] > 0; return n; }, [x, y]); const antes = await n(); const [px, py] = await claro([B.meadow], 3); await mirar(px, py); await elegir('wet'); await pincel(1); await tocar(px, py); await pag.waitForTimeout(400); ver(antes === 0 && await n() === 0, 'los cactus sacados no vuelven al pintar otro terreno', `${antes} ${await n()}`); }
{ const [x, y] = await claro([B.meadow], 3); await mirar(x, y); const n = () => pag.evaluate(() => __sb.grid.flower.reduce((s, f) => s + (f > 0), 0)); const f0 = await n(); await elegir('flowers'); await tocar(x, y); const f1 = await n(); await foto('2-flores'); await elegir('cut_flower'); await pincel(4); await tocar(x, y); const f2 = await n(); ver(f1 > f0 && f2 < f1, 'pone y saca flores', `${f0} ${f1} ${f2}`); }
{ const [x, y] = await claro([B.meadow], 3); await mirar(x, y); await elegir('put_barrel'); await tocar(x, y); ver(/desierto/.test(await cartel()), 'la biznaga avisa dónde va', await cartel()); }
// ---- nenúfares ----
const agua = await pag.evaluate(() => { const g = __sb.grid, l = g.critterState.lily ?? []; let at = null, bd = -1; for (let i = 0; i < g.w * g.h; i++) { const L = g.lakes[g.lakeId[i]]; if (!L || L.sea || L.size < 12 || !g.lakeWet[i] || g.lakeRank[i] !== 2) continue; const x = i % g.w, y = i / g.w | 0, d = Math.min(20, ...l.map(c => Math.hypot(c.x - x, c.y - y))) + Math.min(12, L.size / 20); if (d > bd) { bd = d; at = [x, y]; } } return at; });
if (agua) { const n = () => pag.evaluate(() => (__sb.grid.critterState.lily ?? []).length); await mirar(...agua); const l0 = await n(); await elegir('put_lily'); await tocar(...agua); const l1 = await n(); await foto('3-nenufares'); await elegir('cut_lily'); await pincel(1); await tocar(...agua); const l2 = await n(); ver(l1 === l0 + 1 && l2 === l0, 'pone y saca nenúfares', `${l0} ${l1} ${l2} ${await cartel()}`); await elegir('put_lily'); await tocar(...agua); }
}
if (parte !== 'plantas') {
// ---- casas ----
const cuenta = () => pag.evaluate(() => { const g = __sb.grid; return { ant: g.anthills.filter(a => a.sp !== 'termite').length, mound: g.anthills.filter(a => a.sp === 'termite').length, hive: g.hives.length, burrow: g.burrows.length, den: (g.bearDens ?? []).filter(o => o.cave == null).length }; });
const puestas = {};
for (const [id, k, l] of [['anthill', 'ant', 'anthills'], ['mound', 'mound', 'anthills'], ['put_burrow', 'burrow', 'burrows'], ['put_den', 'den', 'bearDens'], ['hive', 'hive', 'hives']]) {
  const [x, y] = await claro([B.meadow, B.forest, B.savanna], 4); await mirar(x, y); const c0 = await cuenta(); await elegir(id); await tocar(x, y); const c1 = await cuenta(), o = await pag.evaluate(l => { const o = __sb.grid[l]?.at(-1); return o ? [o.x, o.y] : null; }, l); if (!o) { const t = await cartel(); ver(/^Ahí no entra/.test(t), `${id} no entró y avisó`, t); continue; }
  ver(c1[k] === c0[k] + 1, `pone ${id}`, `${JSON.stringify(o)} ${await cartel()}`); await mirar(...o); puestas[k] = o; await pag.mouse.move(5, 300).catch(() => {}); await foto('4-' + k);
  await pag.evaluate(() => __sb.simulate(120)); await elegir('cut_' + k); await pincel(1); const p = k === 'hive' ? [o[0] + 0.3, o[1]] : o; await tocar(...p); ver(!await pag.evaluate(([l, x, y]) => __sb.grid[l].some(o => o.x === x && o.y === y && !o.dead), [l, ...o]), `saca ${id}`, await cartel()); if (k === 'ant' || k === 'hive' || k === 'mound') { const q = await pag.evaluate(k => { const l = __sb.grid.bugs.filter(b => !b.gone && (k === 'mound' ? b.k === 'termite' && !b.a && b.free : b.sw?.from && b.k === (k === 'ant' ? 'ant' : 'bee'))); return [l.length, l.filter(b => b.role === 'queen').length]; }, k); ver(k === 'mound' ? q[0] === 2 : q[0] > 5 && q[1] === 1, `la colonia sale con su reina (${k})`, JSON.stringify(q)); }
  await foto('5-sin-' + k);
}
const sueltas = await pag.evaluate(() => { const g = __sb.grid, n = {}; for (const b of g.bugs) if (!b.gone && (b.sw || (b.k === 'termite' && !b.a))) { const q = n[b.k] ??= { n: 0, reina: 0 }; q.n++; if (b.role === 'queen') q.reina++; } return n; });
console.log('sueltas ahora:', JSON.stringify(sueltas));
// los de adentro: se busca de noche una madriguera con gente y una osera con su oso
const donde = async (l, adentro) => { for (let k = 0; k < 24; k++) { const o = await pag.evaluate(([l, bear]) => { const w = __sb.world, g = __sb.grid; for (const o of g[l] ?? []) { if (o.cave != null) continue; const L = [...w.query('Brain', 'Health')].filter(e => { const b = w.get(e, 'Brain'); return b.inDen && (bear ? b.den === o.id || b.burrow === o.id || b.osera === o.id : b.burrow === o.id); }); if (L.length) return { x: o.x, y: o.y, id: o.id, L }; } return null; }, [l, adentro]); if (o) return o; await pag.evaluate(() => __sb.simulate(150)); } return null; };
const osoAdentro = async () => {                                          // se pone una osera, se suelta un oso al lado y se lo mete a dormir, como entra él (enterBearDen)
  const [x, y] = await claro([B.meadow, B.forest, B.savanna], 4); await mirar(x, y); await elegir('put_den'); await tocar(x, y); const d = await pag.evaluate(() => { const o = (__sb.grid.bearDens ?? []).at(-1); return o && { x: o.x, y: o.y, id: o.id }; }); if (!d) return null; const e = await suelta('bear', d.x, d.y + 1);
  await pag.evaluate(async ([e, id]) => { const M = await import(location.origin + '/src/world/bear-den.js'), w = __sb.world, grid = __sb.grid; grid.bearDens.find(q => q.id === id).owner = e; w.get(e, 'Brain').osera = id; M.enterBearDen({ w, grid, tick: __sb.clock.tick, rng: Math.random }, e, id); w.get(e, 'Brain').asleep = true; }, [e, d.id]); return { ...d, L: [e] };
};
for (const [l, k] of [['burrows', 'burrow'], ['bearDens', 'den']]) {
  const o = k === 'den' ? await osoAdentro() : await donde(l); if (!o) { console.log('nadie adentro para probar', k); continue; }
  await mirar(o.x, o.y); await elegir('cut_' + k); await pincel(1); await tocar(o.x, o.y); await foto('6-salen-' + k);
  const r = await pag.evaluate(([l, id, L]) => { const w = __sb.world, g = __sb.grid; return { queda: g[l].some(o => o.id === id), vivos: L.filter(e => w.get(e, 'Health')?.hp > 0).length, afuera: L.filter(e => { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); return !b.inDen && b.warren !== id && b.osera !== id && g.passable(Math.floor(p.x), Math.floor(p.y)); }).length, eran: L.length }; }, [l, o.id, o.L]);
  ver(!r.queda && r.vivos === r.eran && r.afuera === r.eran, `los de adentro salen vivos (${k})`, `${JSON.stringify(r)} ${await cartel()}`);
}
// casas vacías para el que las quiera, y a guardar y abrir
const vacias = []; for (const [id, l] of [['put_burrow', 'burrows'], ['put_burrow', 'burrows'], ['put_den', 'bearDens']]) { const [x, y] = await claro([B.meadow, B.forest, B.savanna], 4); await mirar(x, y); await elegir(id); await tocar(x, y); const o = await pag.evaluate(l => { const o = __sb.grid[l].at(-1); return o?.hand ? { id: o.id, x: o.x, y: o.y } : null; }, l); if (o) vacias.push([l, o]); }
const c3 = await cuenta(), h3 = await pag.evaluate(() => [...__sb.grid.herb].filter(Boolean).length), s3 = await pag.evaluate(() => __sb.grid.bugs.filter(b => b.sw && !b.gone).length); await pag.evaluate(async () => { const t = await __sb.snapshot(); __sb.load(t); }); await pag.waitForTimeout(800); await pag.evaluate(() => { __sb.clock.speed = 0; __sb.simulate(50); });
const c4 = await cuenta(), h4 = await pag.evaluate(() => [...__sb.grid.herb].filter(Boolean).length), s4 = await pag.evaluate(() => __sb.grid.bugs.filter(b => b.sw && !b.gone).length); c4.burrow = Math.abs(c3.burrow - c4.burrow) < 3 ? c3.burrow : c4.burrow; ver(JSON.stringify([c3, s3]) === JSON.stringify([c4, s4]) && Math.abs(h3 - h4) < 3 && await pag.evaluate(() => __sb.grid.burrows.some(o => o.hand)), 'guardar y abrir deja lo mismo', JSON.stringify([c3, h3, s3, c4, h4, s4]));
ver(vacias.length === 3, 'deja dos madrigueras y una osera vacías', vacias.length); console.log('encimado:', JSON.stringify(await encimado()));
if (dias) {
  for (const [l, o] of vacias) for (const id of l === 'burrows' ? ['rabbit', 'rabbit', 'fox'] : ['bear']) await suelta(id, o.x + 3, o.y + 3); const quien = v => pag.evaluate(v => v.map(([l, o]) => { const q = __sb.grid[l]?.find(p => p.id === o.id); return q ? `${l} ${q.sp ?? 'oso'} dueño ${q.owner} ${q.log?.[0]?.txt}` : `${l} ya no está`; }), v);
  for (let f = Math.round(dias * 3600), t = Date.now(); f > 0; f -= 300) { await pag.evaluate(n => __sb.simulate(n), Math.min(300, f)); if (f % 1200 === 0) console.log(`  faltan ${f}`, Math.round((Date.now() - t) / 1000) + ' s', JSON.stringify(await cuenta()), JSON.stringify(await quien(vacias)), JSON.stringify(await encimado())); }
  console.log('eligieron otro lugar:', await pag.evaluate(() => JSON.stringify({ enjambres: __sb.grid.eth?.enjambreElige ?? 0, termitas: __sb.grid.eth?.termitaPareja ?? 0, sueltas: __sb.grid.bugs.filter(b => b.sw && !b.gone).length, nuevos: __sb.grid.anthills.concat(__sb.grid.hives).filter(a => a.founded).map(a => a.name) }))); await mirar(vacias[0][1].x, vacias[0][1].y); await foto('7-despues');
}
}
ver(!malo.length, 'sin errores', malo.slice(0, 3).join(' | ')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
