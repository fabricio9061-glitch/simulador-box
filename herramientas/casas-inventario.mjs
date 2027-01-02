// La ficha de cada casa (homeCard, en main.js) con casas de todas las razas: que la portada sea igual en todas, que el inventario abra, que no diga nada roto y que no se salga.
// Al final arma a mano lo que en tan pocos días no aparece: un iglú, un castillo, una casa llena, una vacía y cada mejora de cada raza.
// Tarda dos minutos con todas; con una o dos razas por vez, en varias consolas, menos de uno.
//   node herramientas/casas-inventario.mjs [carpeta] [semilla] [medios días=0] [human:12,orc:8,elf:8,dwarf:8,alien:8,neander:8]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [sale = '/tmp/casas', semilla = '777', medios = '0', grupos = 'human:12,orc:8,elf:8,dwarf:8,alien:8,neander:8'] = process.argv.slice(2), malo = new Set();
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => malo.add(String(e.stack ?? e).slice(0, 400)));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); localStorage.setItem('simuladorbox.panelOpen', '1'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
await p.evaluate(gs => {
  const S = __sb, g = S.grid, c = [], out = []; S.clock.speed = 0;
  for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < g.w - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.passable(x + a, y + b)) n++; if (n > 130) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); for (const min of [40, 28, 20, 14]) for (const [, x, y] of c) if (out.length < gs.length && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]);
  out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 4 - 2, y + (i / 4 | 0) - 1, r === 'human' ? undefined : r); });
}, grupos.split(','));
for (let i = 0; i < +medios * 18; i++) await p.evaluate(() => __sb.simulate(100));
const toca = s => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 12, clientY: r.y + r.height / 2 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); if (b.isConnected) { b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); } return true; }, s);
await p.evaluate(() => __sb.simulate(40));
// Una casa hecha para cada raza que todavía no tenga, con su gente adentro de la lista y cosas guardadas.
const V = /main\.js\?v=(\d+)/.exec(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'))[1];
await p.evaluate(async v => {
  const H = await import('/src/world/housing.js'), B = await import('/src/world/build.js'), N = await import(`/src/world/raise-works.js?v=${v}`), { RACE_WORKS } = await import(`/src/data/race-works.js?v=${v}`), R = await import(`/src/world/race-works.js?v=${v}`), w = __sb.world, g = __sb.grid, towns = [], seen = new Set();
  const go = t => { if (!t || typeof t !== 'object' || seen.has(t)) return; seen.add(t); if (t.center && t.huts) towns.push(t); (t.rivals ?? []).forEach(go); }; go(__sb.village);
  for (const t of towns) { const work = RACE_WORKS.find(q => q.race === t.race && ['home', 'tent', 'pod', 'shelter'].includes(q.of)); let ok = false;
    for (let r = 3; r < 30 && !ok; r++) for (let b = -r; b <= r && !ok; b++) for (let a = -r; a <= r && !ok; a++) { const x = Math.floor(t.center[0]) + a, y = Math.floor(t.center[1]) + b; if (Math.max(Math.abs(a), Math.abs(b)) === r && (work ? R.raceFits(w, g, work, x, y) : H.canHut(g, x, y))) { if (work) R.raiseRace(w, g, t, work, x, y, __sb.clock.tick); else { B.placePlan(g, x, y, B.BUILD.HUT, t.id ?? 0); N.buildNow(w, g, t, y * g.w + x, __sb.clock.tick); } ok = true; } } }
  for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.kind !== 'hut' || !s.owners) continue; s.owners = [...w.query('Person', 'Home')].filter(o => (w.get(o, 'Home').village ?? 0) === (s.village ?? 0)).slice(0, 3); if (!w.has(e, 'Inventory')) w.add(e, 'Inventory', { items: {}, capacity: 999 }); const b = w.get(s.owners[0], 'Brain'), I = w.get(e, 'Inventory'); if (b) { b.inside = true; b.job = { type: 'Sleep', hut: e }; } Object.assign(I.items, { wheat: 79, seeds: 63, berries: 9, wood: 4, stone: 12, bread: 3, hide: 2, fish: 5 }); }
}, V);
const L = await p.evaluate(() => { const w = __sb.world, out = {}; for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (!['hut', 'igloo'].includes(s.kind) || s.loose || !s.owners) continue; const k = s.folk ?? (s.alien || s.pod ? 'alien' : s.igloo || s.kind === 'igloo' ? 'igloo' : 'human'); (out[k] ??= []).push([e, s.owners.length]); } for (const k in out) out[k].sort((a, b) => b[1] - a[1]); return out; });
// Qué hay en la portada y en qué orden, sin los datos: tiene que dar lo mismo en todas.
const forma = () => p.evaluate(() => [...document.querySelector('#panel .cin').children].map(e => (e.matches('.jars') ? 'cuadritos: ' + [...e.querySelectorAll('small')].slice(0, 3).map(q => q.textContent.replace(/s$/, '')).join(', ') : e.matches('.cbag') ? 'inventario' : e.matches('.cact') ? 'estado' : e.innerText.split('\n')[0])).join(' | '));
const formas = new Map();
async function mirar(raza, h, n, tam, foto) {
  for (const [w, al] of tam) {
    await p.setViewportSize({ width: w, height: al }); await p.evaluate(h => { __sb.select(null); __sb.select(h); }, h); const donde = `${raza} ${w}x${al}`;
    await p.waitForTimeout(200); await toca('#panel .cback'); if (!await p.waitForFunction(() => document.querySelector('#panel .cbag[data-tab=inventario]'), null, { timeout: 4000, polling: 50 }).catch(() => 0)) { malo.add(`${donde}: sin inventario`); continue; }
    const roto = async que => { const t = await p.locator('#panel').innerText(); if (/undefined|NaN|null|\[object/.test(t)) malo.add(`${donde}, ${que}: dice algo roto`); if (await p.evaluate(() => { const e = document.getElementById('panel'); return e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('.hmates button, .jar, .cbag')].some(q => q.scrollWidth > q.clientWidth + 1); })) malo.add(`${donde}, ${que}: se sale`); return t; };
    await roto('portada'); const f = await forma(); formas.set(f, [...(formas.get(f) ?? []), donde]); if (foto) await p.screenshot({ path: path.join(sale, `${raza}-${w}-ficha.png`) });
    await toca('#panel [data-tab=inventario]'); await p.waitForTimeout(60); const t = await roto('inventario'); if (!/En la casa[\s\S]*Suyo, en el almacén[\s\S]*Lo que lleva cada uno/i.test(t)) malo.add(`${donde}: el inventario no está entero`); if (foto) await p.screenshot({ path: path.join(sale, `${raza}-${w}.png`) });
    await toca('#panel .cback'); await p.waitForTimeout(60); await toca('#panel [data-tab=lacasa]'); await p.waitForTimeout(60); if (!/Entran:/.test(await roto('cómo es'))) malo.add(`${donde}: «Cómo es la casa» no abre`); if (foto) await p.screenshot({ path: path.join(sale, `${raza}-${w}-como.png`) });
    await toca('#panel .cback');
  }
}
const PC = [1280, 800], TODOS = [PC, [390, 844], [844, 390]];
for (const [raza, casas] of Object.entries(L)) for (const [i, [h, n]] of casas.slice(0, 2).entries()) await mirar(raza, h, n, i ? [PC] : TODOS, !i);
// Lo armado a mano, sobre una casa de cada raza (el mundo está en pausa: nadie vive nada de esto).
const poner = (h, o) => p.evaluate(([h, o]) => { const w = __sb.world, s = w.get(h, 'Structure'); if (o.llena) { o.owners = [...w.query('Person', 'Health')].slice(0, 14); delete o.llena; } Object.assign(s, o); }, [h, o]);
const MAS = { elf: ['grove', { of: 'grove3', g: 0.4, wet: 1, by: [] }], orc: ['horde', { of: 'horde3', parts: 2, by: [] }], dwarf: ['deep', { of: 'city3', parts: 2, by: [] }], alien: ['spire', { of: 'skycity3', parts: 2, by: [] }] };
for (const [raza, [campo, up]] of Object.entries(MAS)) if (L[raza]) { const h = L[raza][0][0], of = await p.evaluate(async ([r]) => { const m = await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes(`/world/${r}-folk.js`))); return Object.keys(m.GROW); }, [raza]); await poner(h, { [campo]: 3, up: { ...up, of: of.at(-1) } }); await mirar(raza + '-grande', h, 1, [PC, [390, 844]], true); }
if (L.human) { const h = L.human[0][0]; for (const [k, o] of [['llena', { llena: 1 }], ['vacia', { owners: [] }], ['iglu', { igloo: true, qulliq: true, lit: true, fat: 2 }], ['castillo', { igloo: undefined, hall: 1 }]]) { await poner(h, o); await mirar('human-' + k, h, 0, [PC, [390, 844]], true); } }
if (formas.size > 1) for (const [f, d] of formas) malo.add(`portada distinta en ${d.join(', ')}: ${f}`); else console.log('Portada, igual en todas:', [...formas.keys()][0]);
for (const g of grupos.split(',')) if (!L[g.split(':')[0]]) malo.add(`${g}: no hubo ninguna casa que mirar`);
await nav.close(); srv.close(); console.log('Casas:', Object.entries(L).map(([k, q]) => `${k} ${q.length}`).join(', ')); console.log(malo.size ? 'Para mirar:\n' + [...malo].join('\n') : 'Todo bien'); process.exit(malo.size ? 1 : 0);
