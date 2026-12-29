// Prueba las herramientas de quitar y poner árboles, piedras y minerales: node herramientas/quitar-y-poner.mjs [semilla] [días] [carpeta de las capturas]
// PARTE=manos hace solo lo del ratón y PARTE=vida pone todo y deja correr los días: se pueden correr a la vez. CELULAR=1, con pantalla de celular.
// Con el menú y el ratón de verdad: pone uno de cada uno, arrastra, saca de a uno y con el pincel grande, guarda y abre, y después deja vivir la isla con 8 aldeanos.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), semilla = +(process.argv[2] ?? 11), dias = +(process.argv[3] ?? 3), salida = process.argv[4] ?? '/tmp/quitar-y-poner';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const cel = !!process.env.CELULAR, nav = await chromium.launch(), pag = await nav.newPage({ viewport: cel ? { width: 390, height: 844 } : { width: 1000, height: 860 }, isMobile: cel, hasTouch: cel, deviceScaleFactor: cel ? 2 : 1, locale: 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const parte = process.env.PARTE; const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
const mirar = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight * 0.45 - y * 6 * z; }, [x, y, z]);
const punto = (x, y) => pag.evaluate(([x, y]) => { const c = __sb.cam, r = document.querySelector('.stage').getBoundingClientRect(); return [r.left + c.x + (x + 0.5) * 6 * c.z, r.top + c.y + (y + 0.6) * 6 * c.z]; }, [x, y]);
const elegir = async id => { await pag.evaluate(id => { const b = () => document.querySelector(`[data-t="${id}"]`); if (!b()) document.querySelector('[data-c="terrain"]').click(); if (b().getAttribute('aria-pressed') !== 'true') b().click(); }, id); };
const tocar = async (x, y) => { const [a, b] = await punto(x, y); if (cel) await pag.touchscreen.tap(a, b); else { await pag.mouse.move(a, b); await pag.mouse.down(); await pag.mouse.up(); } await pag.waitForTimeout(60); };
const pincel = async n => { for (let k = 0; k < 5; k++) { if (await pag.evaluate(() => +document.querySelector('[data-brush]').getAttribute('aria-label').match(/\d/)[0]) === n) return; await pag.evaluate(() => document.querySelector('[data-brush]').click()); } };
const foto = async n => { await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
// Por qué no entra una piedra en cada casilla de alrededor (para leer un MAL).
const porque = (x, y) => pag.evaluate(async ([x, y]) => { const g = __sb.grid, W = g.w, N = await import(location.origin + '/src/world/no-overlap.js'), out = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = (y + b) * W + x + a, q = ['tree', 'treeCutUntil', 'bush', 'farm', 'built', 'blocked', 'brook', 'cone', 'ore', 'quarry', 'basalt'].filter(k => g[k]?.[i]); if (g.lakeId[i] >= 0) q.push('lago'); if (!g.terrainPassable(x + a, y + b)) q.push('no se pasa'); if (!N.oreClear(g, i)) q.push('pegado:' + [-1, 1, W, -W].flatMap(d => ['ore', 'tree', 'bush', 'farm'].filter(k => g[k][i + d])).join('+')); out.push(q.join(',') || 'libre'); } return out.join(' | '); }, [x, y]);
const contar = () => pag.evaluate(() => { const g = __sb.grid, o = { arbol: 0 }; for (let i = 0; i < g.tree.length; i++) if (g.tree[i]) o.arbol++; for (const i of g.oreList) o[g.ore[i]] = (o[g.ore[i]] ?? 0) + 1; return o; });
const encimado = () => pag.evaluate(() => { const o = __sb.overlaps(); return Object.fromEntries(Object.entries(o).map(([k, l]) => [k, l.slice(0, 3).join(' ')])); });
const lugar = await pag.evaluate(async () => {                              // un claro de pradera bien grande
  const S = __sb, g = S.grid, W = g.w, { atRock } = await import(location.origin + '/src/world/bare-rock.js'); S.clock.speed = 0; let at = null, bd = 1e9;
  const ok = i => [3, 4, 5].includes(g.map.bio[i]) && !atRock(g, i % W, i / W | 0) && !g.blocked[i] && !(g.lakeId[i] >= 0);
  for (let y = 12; y < g.h - 12; y++) for (let x = 16; x < W - 16; x++) { let mal = 0; for (let b = -7; b <= 7; b += 1) for (let a = -10; a <= 10; a++) if (!ok((y + b) * W + x + a)) mal++; const d = mal * 1000 + Math.hypot(x - W / 2, y - g.h / 2); if (d < bd) { bd = d; at = [x, y]; } } return at;
});
const [X, Y] = lugar, z = cel ? 3 : 6; await mirar(X, Y, z); console.log('claro', lugar, 'antes:', JSON.stringify(await encimado()));
await elegir('cut_tree'); await foto('0-menu'); await pincel(cel ? 3 : 4);
const a0 = await contar(); await tocar(X, Y); if (!cel) { await tocar(X - 6, Y); await tocar(X + 6, Y); } const a1 = await contar(); ver(a1.arbol < a0.arbol || !cel, 'el pincel saca árboles', `${a0.arbol} a ${a1.arbol}`);
await elegir('cut_rock'); await tocar(X, Y); await foto('1-claro');
const { NATURE } = await import(new URL('../src/data/nature-kinds.js', import.meta.url)), ids = NATURE.map(n => [n.id, n.nature, n.put]);
const arboles = ids.filter(n => n[1] === 'tree'), piedras = ids.filter(n => n[1] === 'ore'); let k = 0, total = 0; const puestos = [];
const cols = cel ? 4 : 7, paso = 3, x0 = X - (cols - 1) / 2 * paso | 0;
for (const [id, , put] of [...arboles, ...piedras].slice(0, cel ? 12 : 99)) {
  let x, y; do { x = x0 + (k % cols) * paso; y = Y - 5 + (k / cols | 0) * 3; k++; } while (await pag.evaluate(([x, y]) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (__sb.grid.lakeId[(y + b) * __sb.grid.w + x + a] >= 0) return true; }, [x, y]));   // en una laguna no va
  total++; await elegir(id); await tocar(x, y);
  const r = await pag.evaluate(([x, y, put, tree]) => { const g = __sb.grid; for (let d = 0; d <= 2; d++) for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) { const i = (y + b) * g.w + x + a; if (tree ? g.tree[i] && g.planted[i] === put : g.ore[i] === put) return [x + a, y + b]; } return null; }, [x, y, put, id.startsWith('put_') && arboles.some(a => a[0] === id)]);
  if (r) puestos.push([id, ...r]); else ver(false, `puso ${id}`, `${x},${y} ${await porque(x, y)}`);
}
ver(puestos.length === total, 'puso uno de cada uno', `${puestos.length} de ${total}`); await pag.mouse.move(5, 300); await foto('2-puestos'); console.log('encimado:', JSON.stringify(await encimado()));
// en la sierra
if (parte !== 'vida') {
const cerro = await pag.evaluate(async () => { const g = __sb.grid, W = g.w, { onRock } = await import(location.origin + '/src/world/ground.js'); let at = null, bd = 1e9; for (let y = 10; y < g.h - 10; y++) for (let x = 14; x < W - 14; x++) { let m = 0; for (let b = -3; b <= 3; b++) for (let a = -7; a <= 7; a++) if (!onRock(g, x + a, y + b) || g.ore[(y + b) * W + x + a] || g.cone?.[(y + b) * W + x + a] || [...(g.volcanoes ?? []), ...(g.caves ?? [])].some(v => Math.hypot(v.x - x, v.y - y) < 14)) m++; if (m < bd) { bd = m; at = [x, y]; } } return at; });
await mirar(...cerro, z); const b0 = await contar(); for (const [n, id] of ['put_rock', 'put_iron', 'put_gold', 'put_coal', 'put_obsidian'].entries()) { const cx = cerro[0] - (cel ? 4 : 6) + n * (cel ? 2 : 3), antes = await contar(); await elegir(id); await tocar(cx, cerro[1]); if (JSON.stringify(antes) === JSON.stringify(await contar())) console.log('  en la sierra no entró', id, await porque(cx, cerro[1]), await pag.evaluate(() => [...document.querySelectorAll('[id*=toast],[class*=toast]')].map(e => e.textContent).join(' '))); } await pag.mouse.move(5, 300); await foto('3-sierra');
const b1 = await contar(); ver([1, 2, 3, 4, 5].every(q => (b1[q] ?? 0) > (b0[q] ?? 0)), 'las cinco entran en la sierra', JSON.stringify([b0, b1]));
for (const [q, id] of [[1, 'cut_rock'], [2, 'cut_iron'], [3, 'cut_gold'], [5, 'cut_coal'], [4, 'cut_obsidian']]) { const c0 = await contar(); await elegir(id); await pincel(4); await tocar(...cerro); const c1 = await contar(); ver((c1[q] ?? 0) < c0[q] && [1, 2, 3, 4, 5].every(o => o === q || (c1[o] ?? 0) === (c0[o] ?? 0)) && c1.arbol === c0.arbol, `${id} saca solo lo suyo`, `${c0[q]} a ${c1[q] ?? 0}`); }
await foto('4-sierra-limpia'); await mirar(X, Y, z);
if (!cel) {
  await elegir('cut_tree'); await pincel(1); const [id, px, py] = puestos[2], c0 = await contar(); const [a, b] = await punto(px, py - 1); await pag.mouse.move(a, b); await pag.mouse.down(); await pag.mouse.up(); const c1 = await contar(); ver(c1.arbol === c0.arbol - 1 && !await pag.evaluate(([x, y]) => __sb.grid.tree[y * __sb.grid.w + x], [px, py]), 'tocando la copa saca ese árbol', id);
  await elegir('put_oak'); const [q0, q1] = [await punto(X - 9, Y + 6), await punto(X + 8, Y + 6)]; await pag.mouse.move(...q0); await pag.mouse.down(); await pag.mouse.move(...q1, { steps: 6 }); await pag.mouse.up(); const c2 = await contar(); ver(c2.arbol - c1.arbol > 4, 'arrastrando planta una hilera', c2.arbol - c1.arbol); await foto('5-hilera');
  const agua = await pag.evaluate(() => { const g = __sb.grid; for (let i = 0; i < g.w * g.h; i++) { const x = i % g.w, y = i / g.w | 0; let n = 0; if (x > 8 && y > 8 && x < g.w - 8 && y < g.h - 8) { for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (!g.terrainPassable(x + a, y + b)) n++; if (n === 81) return [x, y]; } } });
  await mirar(...agua, z); const c3 = await contar(); await tocar(...agua); await elegir('put_rock'); await tocar(...agua); const c4 = await contar(); ver(JSON.stringify(c3) === JSON.stringify(c4), 'en el agua no pone nada', await pag.evaluate(() => [...document.querySelectorAll('[id*=toast],[class*=toast]')].map(e => e.textContent).join(' '))); await mirar(X, Y, z);
}
const arbolesDe = () => pag.evaluate(() => { const g = __sb.grid; return [...g.tree].flatMap((t, i) => t ? [i] : []); }), t0 = await arbolesDe(), g0 = await contar(); await pag.evaluate(async () => { const t = await __sb.snapshot(); window.guardada = t; __sb.load(t); }); await pag.waitForTimeout(800); await pag.evaluate(() => { __sb.clock.speed = 0; });
const g1 = await contar(); const t1 = new Set(await arbolesDe()); for (const i of t0) if (!t1.has(i) && await pag.evaluate(i => { const g = __sb.grid; return !g.planted[i] && [1, -1, g.w].some(d => g.ore[i + d]); }, i)) { g0.arbol--; console.log('  un silvestre pegado a una veta de la isla, que se saca siempre al abrir (plantTrees)'); }
  ver(JSON.stringify(g0) === JSON.stringify(g1), 'guardar y abrir deja lo mismo', JSON.stringify([g0, g1]));
}
if (dias && parte !== 'manos') {
  await pag.evaluate(([x, y]) => { for (let i = 0; i < 8; i++) __sb.summon(x - 3 + i % 4, y + 9 + (i >> 2)); }, [X, Y]); const vistos = {}; let t = Date.now();
  for (let f = Math.round(dias * 3600); f > 0; f -= 300) { await pag.evaluate(n => __sb.simulate(n), Math.min(300, f)); if (f % 1800 === 0) { const o = await encimado(); for (const c in o) (vistos[c] ??= []).push(o[c]); console.log(`  faltan ${f}`, JSON.stringify(await contar()), Math.round((Date.now() - t) / 1000) + ' s', JSON.stringify(o)); } }
  const quedan = await pag.evaluate(l => l.filter(([, x, y]) => { const i = y * __sb.grid.w + x; return __sb.grid.tree[i] || __sb.grid.ore[i]; }).length, puestos); console.log(`de los ${puestos.length} puestos quedan ${quedan} (el resto lo sacamos o lo usaron los aldeanos)`, JSON.stringify(vistos)); await pag.waitForTimeout(500); await foto('6-despues');
}
ver(!malo.length, 'sin errores', malo.slice(0, 3).join(' | ')); await nav.close(); srv.close(); process.exit(malo.length ? 1 : 0);
