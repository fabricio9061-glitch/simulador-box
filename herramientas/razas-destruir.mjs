// Lo que construye cada raza, quemado, volado, abandonado y arreglado: node herramientas/razas-destruir.mjs RAZA [carpeta] [semilla]
// Pone hechas todas las construcciones de esa raza (RACE_WORKS) y mira tres cosas, cada una con su captura: qué deja una explosión y qué deja el fuego
// (y si el fuego apagado a tiempo se arregla), que no quede marcada ninguna obra de la gente, y qué queda del pueblo cuando se muere el último.
// PARTE=tizne, fuego, bomba, vacio, tornado o lluvia: solo esa parte, para correr varias a la vez · SOLO=tent,pit solo esas construcciones · Z=5 el aumento de las capturas.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), raza = process.argv[2] ?? 'orc', salida = process.argv[3] ?? '/tmp/destruir', semilla = +(process.argv[4] ?? 2026), E = process.env;
const { chromium } = createRequire(import.meta.url)('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1300, height: 860 }, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.addStyleTag({ content: '#menu,.dock,.hud,.top,.tip{opacity:0!important}' });
console.log(JSON.stringify(await pag.evaluate(async ([raza, solo]) => {
  const S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], de = n => import(performance.getEntriesByType('resource').find(r => r.name.includes('/src/' + n))?.name ?? '/src/' + n + V); S.clock.speed = 0;
  const w = new Proxy(S.world, { get: (t, k) => (k === 'real' ? S.world : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
  S.simulate(1);                                                  // termina el paso a medio hacer: sacar seres en el medio lo rompe
  for (const e of [...w.query('Species')]) if (!w.has(e, 'Person')) w.destroy(e);
  let at = null, bs = -1; for (let y = 22; y < H - 22; y += 2) for (let x = 26; x < W - 26; x += 2) { let n = 0; for (let b = -16; b <= 16; b += 2) for (let a = -22; a <= 22; a += 2) if (g.passable(x + a, y + b) && [2, 3, 4, 5, 6].includes(m.bio[(y + b) * W + x + a])) n++; if (n > bs) { bs = n; at = [x, y]; } }
  for (let b = -17; b <= 17; b++) for (let a = -24; a <= 24; a++) { const i = (at[1] + b) * W + at[0] + a; if (g.tree[i]) { g.tree[i] = 0; g.treeVersion++; } g.bush[i] = 0; g.herb && (g.herb[i] = 0); if (g.ore?.[i]) { g.ore[i] = 0; } g.treeCutUntil[i] = 0; } g.oreList = (g.oreList ?? []).filter(i => g.ore[i]); g.bushList = (g.bushList ?? []).filter(i => g.bush[i]);
  for (let i = 0; i < 8; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), raza);
  const towns = () => [S.village, ...(S.village?.rivals ?? [])].filter(Boolean), PLENTY = { dwarf: { stone: 60, wood: 40, iron: 12, coal: 12, shroom: 60 }, elf: { berries: 60, walnut: 40, apple: 30 }, orc: { meat: 60, dmeat: 40, hide: 40, wood: 40, bones: 30 }, alien: { glow: 60, shroom: 20 }, neander: { dmeat: 60, hide: 40, wood: 40 } }[raza];
  const fill = () => { for (const v of towns()) { const I = w.get(v.storage, 'Inventory'); if (I && v.race) for (const [k, q] of Object.entries(PLENTY)) I.items[k] = Math.max(I.items[k] ?? 0, q); } for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); n.hunger = n.energy = 1; if (n.thirst != null) n.thirst = 1; } };
  const run = k => { for (let i = 0; i < k; i += 25) { fill(); S.simulate(Math.min(25, k - i)); } }, centro = () => { const v = towns().find(v => v.race === raza), s = v && w.get(v.storage, 'Structure'); return s && (s.folk || s.alien); };
  run(900); for (let i = 0; i < 12 && !centro(); i++) run(300);               // hasta que esté hecho el centro del pueblo
  const RW = await de('world/race-works.js'), { RACE_WORKS } = await de('data/race-works.js'), F = await de('world/fire.js'), v = towns().find(v => v.race === raza), puestas = [];
  for (const q of RACE_WORKS.filter(q => q.race === raza && q.of !== 'bridge' && (!solo || solo.includes(q.of)))) { let b = null, bd = 1e9; for (let y = at[1] - 16; y <= at[1] + 16; y++) for (let x = at[0] - 22; x <= at[0] + 22; x++) { const d = Math.hypot(x - at[0], (y - at[1]) * 1.4); if (d > 4 && d < bd && RW.raceFits(S.world, g, q, x, y) && !puestas.some(o => Math.abs(o[1] - x) < 7 && Math.abs(o[2] - y) < 5)) { bd = d; b = [x, y]; } } if (b) puestas.push([RW.raiseRace(w, g, v, q, ...b, S.clock.tick), ...b, q.of]); else puestas.push([null, 0, 0, q.of + ' no entró']); }
  const vivas = () => [...w.query('Structure', 'Position')].map(e => ({ e, ...w.get(e, 'Structure'), x: w.get(e, 'Position').x, y: w.get(e, 'Position').y }));
  window.A = { T: await de('world/tornado.js'), w, at, v: () => v, run, vivas, F, puestas: puestas.filter(p => p[0] != null), ruinas: () => vivas().filter(s => s.kind === 'ruin'), ajenas: () => g.planList.map(i => [i % W, i / W | 0, g.plan[i]]), folk: () => [...w.query('Person', 'Health')].filter(e => !w.has(e, 'Carcass')) };
  return { at, puestas: puestas.map(p => p[3]), sinLugar: 0 };
}, [raza, E.SOLO?.split(',')])));
const foto = async (n, x, y, z = +(E.Z ?? 4)) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(900); await pag.screenshot({ path: path.join(salida, `${raza}-${n}.png`) }); };
const [cx, cy] = await pag.evaluate(() => A.at); await foto('0-entero', cx, cy);
const A0 = await pag.evaluate(() => __sb.world.get(A.v().storage, 'Structure').name);
const guardado = await pag.evaluate(() => __sb.snapshot());
const parte = k => !E.PARTE || E.PARTE.split(',').includes(k), abrir = async () => { await pag.evaluate(s => { __sb.load(s); __sb.clock.speed = 0; __sb.simulate(1); }, guardado); };
if (parte('tizne')) {
// 1. El fuego: prende el pie de cada una. Primero lo apagan a la mitad y se ve si lo arreglan; después arde del todo.
const arde = await pag.evaluate(() => { const S = __sb, g = S.grid, sAt = A.F.structures(S.world, g), out = {}; for (const [e, x, y, of] of A.puestas) { const s = sAt.get(y * g.w + x), f = A.F.fuelAt(g, y * g.w + x, S.clock.tick, sAt); out[of] = f; if (f === 'house' || f === 'stone') A.F.ignite(g, y * g.w + x, S.clock.tick, f); } return out; }); console.log('qué arde:', JSON.stringify(arde));
await pag.evaluate(() => { for (let i = 0; i < 30; i++) __sb.simulate(10); }); await foto('1-ardiendo', cx, cy);
await pag.evaluate(() => { const g = __sb.grid; for (const i of g.fireList) g.fire[i] = 0; g.fireList = []; __sb.simulate(5); }); const tizne = await pag.evaluate(() => A.vivas().filter(s => s.char > 0.06).map(s => s.name)); console.log('tiznadas:', tizne.join(', ')); await foto('2-tiznado', cx, cy);
await pag.evaluate(() => { A.hizo = {}; for (let i = 0; i < 36; i++) { A.run(100); for (const e of A.folk()) { const j = A.w.get(e, 'Brain').job?.type ?? '-'; A.hizo[j] = (A.hizo[j] ?? 0) + 1; } } }); console.log('en qué se les fue el día:', await pag.evaluate(() => JSON.stringify(A.hizo)));
console.log('un día después siguen tiznadas:', await pag.evaluate(() => A.vivas().filter(s => s.char > 0.06).map(s => s.name).join(', ')), '·', await pag.evaluate(() => A.folk().map(e => A.w.get(e, 'Brain').label).join(' | ')));
}
if (parte('fuego')) { await abrir();
console.log('prende:', await pag.evaluate(() => { const S = __sb, g = S.grid, sAt = A.F.structures(S.world, g), que = []; for (const [, x, y] of A.puestas) { const f = A.F.fuelAt(g, y * g.w + x, S.clock.tick, sAt); if (f === 'house' || f === 'stone') A.F.ignite(g, y * g.w + x, S.clock.tick, f); que.push(f + ':' + g.fire[y * g.w + x]); } que.push(g.fireList?.length, g.weather); S.simulate(10); que.push(g.fireList?.length); for (let i = 0; i < 80; i++) S.simulate(10); return que.join(' '); }));
const quedan = await pag.evaluate(() => ({ ruinas: [...__sb.world.query('Structure')].map(e => __sb.world.get(e, 'Structure')).filter(s => s.kind === 'ruin').map(s => s.name), planes: __sb.grid.planList.map(i => __sb.grid.plan[i]) })); console.log('quemadas:', JSON.stringify(quedan)); await foto('3-quemado', cx, cy);
ver(!quedan.planes.length, 'después del fuego nadie marcó obras de la gente', JSON.stringify(quedan.planes));
// 2. Una bomba en cada una.
}
if (parte('bomba')) { await abrir(); await pag.evaluate(() => { for (const [, x, y] of A.puestas) { __sb.god('dynamite', x + 0.5, y + 0.8); } __sb.simulate(260); });
const volo = await pag.evaluate(() => ({ ruinas: [...__sb.world.query('Structure')].map(e => __sb.world.get(e, 'Structure')).filter(s => s.kind === 'ruin').map(s => s.name), planes: __sb.grid.planList.map(i => __sb.grid.plan[i]), enteras: [...__sb.world.query('Structure')].map(e => __sb.world.get(e, 'Structure')).filter(s => s.kind !== 'ruin').map(s => s.name) })); console.log('voladas:', JSON.stringify(volo)); await foto('4-volado', cx, cy);
ver(volo.ruinas.length > 0, 'la explosión deja restos'); ver(!volo.planes.length, 'después de la explosión nadie marcó obras de la gente', JSON.stringify(volo.planes));
// 3. Se mueren todos.
}
if (parte('vacio')) { await abrir(); await pag.evaluate(() => { const w = __sb.world; for (const e of [...w.query('Person', 'Health')]) { w.get(e, 'Health').hp = 0; w.get(e, 'Health').cause = 'prueba'; } __sb.simulate(700); });
const solo = await pag.evaluate(() => [...__sb.world.query('Structure')].map(e => __sb.world.get(e, 'Structure')).map(s => s.kind + ' ' + s.name)); console.log('sin nadie:', solo.join(', ')); ver(!A0 || solo.includes('ruin ' + A0), 'el centro también deja restos', A0); await foto('5-abandonado', cx, cy);
ver(solo.some(s => /^ruin/.test(s)), 'el pueblo vacío no se esfuma');
for (const [n, k] of [['6-abandonado-medio', 0.3], ['7-abandonado-viejo', 0.6], ['8-escombros', 0.8]]) { await pag.evaluate(k => { for (const e of __sb.world.query('Structure')) { const s = __sb.world.get(e, 'Structure'); if (s.kind === 'ruin') s.wear = k; } __sb.simulate(1); }, k); await foto(n, cx, cy); }
console.log('encimado antes de guardar:', await pag.evaluate(() => { const g = __sb.grid, o = __sb.overlaps(); return JSON.stringify([o, (o['dos en una casilla'] ?? []).map(([x, y]) => { const i = y * g.w + x; return { arbol: g.tree[i], mata: g.bush[i], piedra: g.ore?.[i], hierba: g.herb?.[i], flor: g.flower?.[i], campo: g.farm[i] }; })]); }));
const enc = await pag.evaluate(() => { const s = __sb.snapshot(); __sb.load(s); return [__sb.overlaps(), [...__sb.world.query('Structure')].filter(e => __sb.world.get(e, 'Structure').kind === 'ruin').length]; }); console.log('guardar y abrir:', JSON.stringify(enc)); }
// Llueve con todo prendido: la lluvia lo apaga, así que quedan tiznadas y ninguna se cae.
if (parte('lluvia')) { await abrir(); const L = await pag.evaluate(() => { const S = __sb, g = S.grid, w = S.world, sAt = A.F.structures(w, g); let n = 0; for (const [, x, y] of A.puestas) { const f = A.F.fuelAt(g, y * g.w + x, S.clock.tick, sAt); if (f === 'house') { n++; A.F.ignite(g, y * g.w + x, S.clock.tick, f); } }
  S.simulate(150); for (let i = 0; i < 30; i++) { g.weather = 'rain'; S.simulate(5); } g.weather = 'clear'; S.simulate(300); const L = [...w.query('Structure')].map(e => w.get(e, 'Structure')); return { n, tiznadas: L.filter(s => s.kind !== 'ruin' && s.char > 0.06).map(s => `${s.name} ${s.char.toFixed(2)}`), restos: L.filter(s => s.kind === 'ruin').map(s => s.name) }; }); console.log('lluvia:', JSON.stringify(L)); ver(L.n < 3 || L.tiznadas.length > L.restos.length, 'la lluvia apaga lo que arde y no lo tira'); }
// 4. Un tornado quieto encima de cada una.
if (parte('tornado')) { await abrir(); console.log('tornado:', await pag.evaluate(async () => { const S = __sb, g = S.grid, w = S.world, R = A.T, out = [];
  for (const [e0, x, y, of] of A.puestas) { const here = () => { for (const e of w.query('Structure', 'Position')) { const q = w.get(e, 'Position'); if (Math.floor(q.x) === x && Math.floor(q.y) === y) return w.get(e, 'Structure'); } }; let n = 0; for (; n < 400 && here()?.kind !== 'ruin'; n++) { g.tornados = [{ id: 'p', x: x + 0.5, y: y + 0.5, lx: x, ly: y, a: 0, born: -999, until: 1e9, hits: 0 }]; R.tornadoTick(w, g, Math.random, 4 * n); } out.push(`${of}:${here()?.kind === 'ruin' ? 'cae ' + n : 'aguanta'}`); }
  g.tornados = []; S.simulate(5); return out.join(', ') + ' · obras de la gente: ' + g.planList.length; })); await foto('9-tornado', cx, cy); }
ver(!malo.length, 'sin errores', malo.slice(0, 3).join('\n')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
