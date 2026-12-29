// Prueba el bosque de los elfos: node herramientas/elfos.mjs [semilla] [días] [elfos] [personas al lado] [carpeta de las capturas]
// Con IDIOMA=en (o pt, zh) lo abre en ese idioma y dice qué quedó sin traducir.
// Con PARTE=noche (o curar, lobo, tocon, fin) hace solo esa parte después de los días: así se pueden correr a la vez.
// Los pone, deja pasar los días, y mira: qué creció, si comen, el baile de noche, un ciervo y un lobo lastimados, un lobo que se acerca, un árbol cortado, guardar y abrir, y uno que muere.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, cuantos, gente] = [2026, 3, 6, 0].map((d, i) => +(process.argv[2 + i] ?? d)), salida = process.argv[6] ?? '/tmp/elfos', idioma = process.env.IDIOMA;
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: idioma ?? 'es' }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(([seed]) => { localStorage.setItem('simuladorbox.shaders', '1'); window.claude = { hot: { data: { seed } } }; }, [semilla]);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d${idioma ? '&faltan' : ''}`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(([n, gente]) => {
  const S = __sb, m = S.map, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) }), W = m.w ?? m.W, H = m.h ?? m.H; S.clock.speed = 0; let at = null, bd = 1e9;
  for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const d = Math.hypot(x - W / 2, y - H / 2); if (m.bio[y * W + x] === 5 && d < bd) { bd = d; at = [x, y]; } }
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'elf');
  for (let i = 0; i < gente; i++) S.summon(at[0] + 14 + i % 3, at[1] + (i / 3 | 0));
  const st = e => w.get(e, 'Structure');
  window.A = {
    town: () => (S.village.race ? S.village : (S.village.rivals ?? []).find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === 'elf' && !w.has(e, 'Carcass')),
    built: k => [...w.query('Structure', 'Position')].filter(e => st(e).folk && (!k || st(e).kind === k)),
    state() { const o = {}, v = A.town(); for (const e of A.built()) { const k = (st(e).heart ? 'heart' : st(e).kind) + (st(e).of ? ':' + st(e).of : '') + (st(e).loose ? ' suelto' : ''); o[k] = (o[k] ?? 0) + 1; }
      return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), elfos: A.folk().length, gente: [...w.query('Person', 'Health')].length - A.folk().length, ...o, guardan: { ...w.get(v.storage, 'Inventory')?.items }, madre: +(st(v.storage).g ?? 0).toFixed(2), crece: A.built('work').map(e => [st(e).of, !!st(e).seed, st(e).knots, +st(e).g.toFixed(2), +st(e).wet.toFixed(2)]), hierbas: A.built('herbs').map(e => +st(e).n.toFixed(1)), arboles: A.folk().filter(e => w.get(e, 'Brain').myTree != null).length, plantados: v.planted ?? 0, brotados: v.sprouted ?? 0, curas: v.cures ?? 0, porBrotar: v.sprouting?.length ?? 0,
        hambre: A.folk().map(e => +w.get(e, 'Needs').hunger.toFixed(2)), vida: A.folk().map(e => Math.round(w.get(e, 'Health').hp)), hacen: A.folk().map(e => w.get(e, 'Brain').label) }; },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
  };
}, [cuantos, gente]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const lugar = e => pag.evaluate(e => { const p = __sb.world.get(e, 'Position'); return [p.x, p.y]; }, e);
const sim = n => pag.evaluate(n => { if (!A.diary) return __sb.simulate(n); for (let k = 0; k < n; k += 5) { __sb.simulate(5); A.diary(); } }, n), estado = () => pag.evaluate(() => A.state()), centro = () => pag.evaluate(() => A.town().center);
if (process.env.DIARIO) await pag.evaluate(() => {                            // con DIARIO=1 cuenta en qué se les va el día y dónde se cortan sus trabajos
  const w = __sb.world, last = new Map(), D = window.DIARY = {}; A.diary = () => { for (const e of A.folk()) { const b = w.get(e, 'Brain'), j = b.job, L = last.get(e); if (L && L.j === j) { L.n += 5; L.at = b.label; continue; } if (L?.j) { const r = D[L.j.type] ??= { veces: 0, ticks: 0, fin: {} }; r.veces++; r.ticks += L.n; const k = `${L.at} > ${j?.type ?? '-'}`; r.fin[k] = (r.fin[k] ?? 0) + 1; } last.set(e, { j, n: 0, at: b.label }); } };
});
const parte = q => !process.env.PARTE || process.env.PARTE === q;
const dar = of => pag.evaluate(async of => {                                 // con pocos días todavía no llegaron a tenerlo: se lo da hecho
  if (A.built(of).length) return; const { knot } = await import(performance.getEntriesByType('resource').find(r => r.name.includes('/elf-folk.js')).name); let e; for (let k = 0; k < 60 && (e = A.built('work')[0]) == null; k++) __sb.simulate(50); const s = __sb.world.get(e, 'Structure'); Object.assign(s, { of, seed: 'walnut', g: 1, knots: 2 }); knot(__sb.world, __sb.grid, A.town(), e, A.folk()[0], __sb.clock.tick);
}, of);
const visto = {};
async function mirar() {                                                    // si justo está pasando algo que cuesta ver, lo fotografía
  const q = await pag.evaluate(() => { const w = __sb.world, o = {}; for (const e of A.folk()) { const j = w.get(e, 'Brain').job, k = !j ? null : j.type === 'GuideBranch' && j.act ? 'guiar' : j.type === 'Nurture' && j.orb ? 'agua' : j.type === 'HealBeast' && j.phase === 'heal' ? 'curar' : j.type === 'Resprout' && j.act ? 'tocon' : j.type === 'OwnTree' && j.sit ? 'arbol' : j.type === 'TreeHide' && j.up >= 22 ? 'escondido' : j.type === 'MoonDance' && j.in && A.folk().filter(o => w.get(o, 'Brain').job?.in).length > 2 ? 'baile' : null; if (k) o[k] = w.get(e, 'Position'); } return o; });
  for (const [k, p] of Object.entries(q)) if ((visto[k] = (visto[k] ?? 0) + 1) === 1) await foto(k, p.x, p.y, 6);
}
for (let f = Math.round(dias * 3600), k = 0; f > 0; f -= 150) { await sim(Math.min(150, f)); await mirar(); if (++k % 6 === 0) console.log(JSON.stringify(await estado())); }
if (process.env.DIARIO) for (const [k, r] of Object.entries(await pag.evaluate(() => DIARY)).sort((a, b) => b[1].ticks - a[1].ticks)) console.log(k, r.veces, r.ticks, JSON.stringify(Object.entries(r.fin).sort((a, b) => b[1] - a[1]).slice(0, 5)));
ver(await pag.evaluate(n => A.folk().length >= n, cuantos), 'siguen vivos todos');
await sim(10); const enc = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc));
let c = await centro();
if (parte('noche')) {
await pag.evaluate(() => A.until(12)); await foto('dia', c[0], c[1]);
await dar('glade'); await pag.evaluate(() => A.until(20.5)); for (let k = 0; k < 30 && !visto.baile; k++) { await sim(20); await mirar(); } { const p = await pag.evaluate(() => A.built('glade')[0] ?? null); if (p != null) { const q = await lugar(p); await foto('noche', q[0], q[1], 5); } }
console.log('de noche:', JSON.stringify((await estado()).hacen), await pag.evaluate(() => A.built('glade').map(e => __sb.world.get(e, 'Structure').song))); ver(visto.baile > 0, 'de noche bailan en el claro');
}
for (const id of ['deer', 'wolf']) if (parte('curar')) {
  await pag.evaluate(() => A.until(9)); const antes = (await estado()).curas;
  await dar('herbs');
  const o = await pag.evaluate(async id => { const w = __sb.world, v = A.town(), { spawnAnimal } = await import(location.origin + '/src/entities/spawn.js'), at = A.folk().map(e => w.get(e, 'Position'))[0], h = A.built('herbs')[0]; if (h != null) w.get(h, 'Structure').n = Math.max(4, w.get(h, 'Structure').n); const e = spawnAnimal(w, Object.assign(() => Math.random(), { gauss: () => 0 }), id, Math.floor(at.x) + 5, Math.floor(at.y) + 2), H = w.get(e, 'Health'); H.hp = H.max * 0.4; w.get(e, 'Needs').hunger = 1; return e; }, id);
  for (let k = 0; k < 40 && (await estado()).curas === antes; k++) { await sim(40); await mirar(); if (process.env.DIARIO) console.log(await pag.evaluate(o => { const w = __sb.world, q = w.get(o, 'Position'), h = w.get(o, 'Health'); return JSON.stringify([A.town().hurt === o, h && +(h.hp / h.max).toFixed(2), q && [q.x | 0, q.y | 0], w.get(o, 'Brain')?.label, A.folk().map(e => w.get(e, 'Brain').label)]); }, o)); }
  const r = await pag.evaluate(o => { const w = __sb.world; return w.has(o, 'Health') ? { vida: +(w.get(o, 'Health').hp / w.get(o, 'Health').max).toFixed(2), debe: w.get(o, 'Brain').owes } : null; }, o); console.log(id, JSON.stringify(r)); ver((await estado()).curas > antes, `curan a un ${id} lastimado`); delete visto.curar;
}
if (parte('lobo')) {
  await pag.evaluate(() => A.until(10)); await pag.evaluate(async () => { const w = __sb.world, { spawnAnimal } = await import(location.origin + '/src/entities/spawn.js'), p = w.get(A.folk()[0], 'Position'); for (let i = 0; i < 2; i++) { const e = spawnAnimal(w, Object.assign(() => Math.random(), { gauss: () => 0 }), 'wolf', Math.floor(p.x) + 5, Math.floor(p.y) + i); w.get(e, 'Needs').hunger = 0.1; } });
  for (let k = 0; k < 60; k++) { await sim(10); await mirar(); } console.log('se escondieron:', visto.escondido ?? 0); ver(visto.escondido > 0, 'alguno se esconde en un árbol'); await sim(1500); ver(await pag.evaluate(() => A.folk().every(e => { const b = __sb.world.get(e, 'Brain'); return b.job?.type === 'TreeHide' || !b.job?.pz; })), 'después bajan');
}
if (parte('tocon')) {
  await pag.evaluate(() => A.until(8)); const n = await pag.evaluate(async () => { const g = __sb.grid, v = A.town(), W = g.w, { cutTree } = await import(location.origin + '/src/world/trees.js'); let n = 0; for (let r = 4; r < 12 && n < 4; r++) for (let y = -r; y <= r && n < 4; y++) for (let x = -r; x <= r && n < 4; x++) { const i = (v.center[1] + y) * W + v.center[0] + x; if (Math.max(Math.abs(x), Math.abs(y)) === r && g.tree[i] && cutTree(g, i, __sb.clock.tick)) n++; } return n; });
  const antes = (await estado()).brotados; for (let k = 0; k < 40; k++) { await sim(40); await mirar(); } const d = (await estado()).brotados - antes; ver(d > 0, 'hacen brotar los tocones', `${d} de ${n}`);
}
if (parte('fin')) {
await pag.evaluate(() => A.until(12)); await pag.evaluate(() => __sb.select(A.town().storage)); await foto('heart', c[0], c[1], 6);
for (const k of ['herbs', 'glade', 'hut']) { const e = await pag.evaluate(k => { const e = A.built(k)[0] ?? null; __sb.select(e); return e; }, k); if (e != null) { const p = await lugar(e); await foto(k, p[0], p[1], 6); } }
await pag.evaluate(() => __sb.select(A.town().eldest ?? A.folk()[0])); { const p = await lugar(await pag.evaluate(() => A.town().eldest ?? A.folk()[0])); await foto('ficha', p[0], p[1], 8); }
const ab = await pag.evaluate(() => { const a = A.state(), s = __sb.snapshot(), t0 = performance.now(), ok = __sb.load(s), b = A.state(); return { ok, igual: JSON.stringify({ ...a, hacen: 0 }) === JSON.stringify({ ...b, hacen: 0 }), a, b }; });
ver(ab.igual, 'guardar y abrir deja todo igual', ab.igual ? '' : JSON.stringify([ab.a, ab.b])); await pag.evaluate(() => __sb.simulate(200));
await pag.evaluate(() => A.until(14));
const m = await pag.evaluate(() => { const w = __sb.world, e = A.folk()[0]; w.get(e, 'Health').hp = 0; w.get(e, 'Health').cause = 'prueba'; __sb.simulate(60); return { e, cuerpo: w.has(e, 'Carcass'), hay: w.has(e, 'Position') }; });
ver(m.cuerpo || !m.hay, 'el que muere deja su cuerpo', JSON.stringify(m)); if (m.hay) { const p = await lugar(m.e); await pag.evaluate(e => __sb.select(e), m.e); await foto('muerto', p[0], p[1], 8); }
await pag.evaluate(() => __sb.simulate(1500));
}
console.log(JSON.stringify(await estado())); console.log('crónica:', (await pag.evaluate(() => A.town().log.map(l => `${l.day}: ${l.text}`))).join('\n  '));
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...(window.__faltan ?? [])]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
