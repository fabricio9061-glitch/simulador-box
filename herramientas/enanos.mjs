// Prueba el pueblo de los enanos: node herramientas/enanos.mjs [semilla] [días] [enanos] [personas al lado] [carpeta de las capturas]
// Con IDIOMA=en (o pt, zh) lo abre en ese idioma y dice qué quedó sin traducir.
// Los pone, deja pasar los días, y mira: qué levantaron, si pasan hambre, la noche, un lobo que los ataca (agravio, y si lo saldan), un nacimiento apurado, guardar y abrir, y uno que muere.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla, dias, cuantos, gente] = [2026, 3, 6, 0].map((d, i) => +(process.argv[2 + i] ?? d)), salida = process.argv[6] ?? '/tmp/enanos', idioma = process.env.IDIOMA;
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
  for (let i = 0; i < n; i++) S.summon(at[0] + i % 3, at[1] + (i / 3 | 0), 'dwarf');
  for (let i = 0; i < gente; i++) S.summon(at[0] + 14 + i % 3, at[1] + (i / 3 | 0));
  const st = e => w.get(e, 'Structure');
  window.A = {
    towns: () => [S.village, ...(S.village.others ?? S.village.towns ?? [])],
    town: () => (S.village.race ? S.village : Object.values(S.village).filter(Array.isArray).flat().find(v => v?.race)),
    folk: () => [...w.query('Person', 'Health')].filter(e => w.get(e, 'Person').race === 'dwarf' && !w.has(e, 'Carcass')),
    built: k => [...w.query('Structure', 'Position')].filter(e => st(e).folk && (!k || st(e).kind === k)),
    state() { const o = {}; for (const e of A.built()) { const k = st(e).gate ? 'boca' : st(e).kind + (st(e).of ? ':' + st(e).of : ''); o[k] = (o[k] ?? 0) + 1; }
      return { dia: S.clock.day, hora: +S.clock.hour.toFixed(1), enanos: A.folk().length, gente: [...w.query('Person', 'Health')].length - A.folk().length, ...o, guardan: { ...w.get(A.town().storage, 'Inventory')?.items }, galeria: [w.get(A.town().storage, 'Structure').depth, w.get(A.town().storage, 'Structure').vein], obras: (A.town().hoard ?? []).map(q => q.what + ' ' + q.name + ' ' + q.fine), agravios: (A.town().grudges ?? []).map(g => [g.beast, g.hurt, g.paid]), hambre: A.folk().map(e => +w.get(e, 'Needs').hunger.toFixed(2)), sed: A.folk().map(e => +w.get(e, 'Needs').thirst.toFixed(2)), etapa: A.town().stage, guia: A.town().head, saben: A.town().lore, practica: A.folk().map(e => w.get(e, 'Brain').tried ?? 0), hacen: A.folk().map(e => w.get(e, 'Brain').label) }; },
    until(h) { for (let i = 0; i < 4000 && Math.abs(S.clock.hour - h) > 0.1; i++) S.simulate(1); },
  };
}, [cuantos, gente]);
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1500); await pag.screenshot({ path: path.join(salida, `${n}.png`) }); };
const lugar = e => pag.evaluate(e => { const p = __sb.world.get(e, 'Position'); return [p.x, p.y]; }, e);
// La piedra: que se los vea cortarla arriba, salir cargados del túnel, amontonarla y llevarla. Se mira de a 20 pasos el primer día.
{ const visto = {}; for (let k = 0; k < 150 && Object.keys(visto).length < 4; k++) {
  const q = await pag.evaluate(() => { __sb.simulate(20); const w = __sb.world, out = []; for (const e of A.folk()) { const b = w.get(e, 'Brain'), j = b.job, quieto = !w.get(e, 'Mover').path.length; if (b.inside || !j) continue; const que = j.type === 'Mine' && quieto && j.left > 0 && j.phase !== 'tool' ? 'corta' : j.type === 'Haul' && w.get(e, 'Inventory').items.stone > 0 ? 'vuelve' : j.type === 'Delve' && j.phase === 'dump' ? 'amontona' : j.type === 'Mason' && j.slab && !quieto ? 'lleva' : null; if (que) out.push([que, e]); } return out; });
  for (const [que, e] of q) if (!visto[que]) { visto[que] = 1; const p = await lugar(e); await foto('piedra-' + que, p[0], p[1], 8); }
} ver(visto.lleva && (visto.corta || visto.amontona), 'se los ve ir por la piedra y traerla', Object.keys(visto).join(', ')); }
for (let f = Math.round(dias * 3600) - 1200, k = 0; f > 0; f -= 300) { await pag.evaluate(n => __sb.simulate(n), Math.min(300, f)); if (++k % 6 === 0) console.log(JSON.stringify(await pag.evaluate(() => A.state()))); }
ver(await pag.evaluate(n => A.folk().length >= n, cuantos), 'siguen vivos todos');
await pag.evaluate(() => __sb.simulate(10));                             // lo que tapaba una obra recién empezada se corre a los 5 pasos
const enc = await pag.evaluate(() => __sb.overlaps()); ver(!Object.keys(enc).length, 'nada encimado', JSON.stringify(enc));
const c = await pag.evaluate(() => A.town().center);
await pag.evaluate(() => A.until(12)); await foto('dia', c[0], c[1]);
await pag.evaluate(() => A.until(21)); await foto('noche', c[0], c[1]);
console.log('de noche:', JSON.stringify(await pag.evaluate(() => A.state().hacen)));
await pag.evaluate(() => A.until(9));
const lobo = await pag.evaluate(async () => {                                       // un lobo con hambre al lado del que está afuera
  const w = __sb.world, e = A.folk().find(o => !w.get(o, 'Brain').inside && !w.get(o, 'Brain').asleep && w.get(o, 'Age')) ?? A.folk()[0], p = w.get(e, 'Position'), { spawnAnimal } = await import('/src/entities/spawn.js'), x = spawnAnimal(w, Object.assign(() => Math.random(), { gauss: () => 0 }), 'wolf', Math.floor(p.x) + 2, Math.floor(p.y));
  const h = w.get(e, 'Health'); h.hp = Math.min(h.hp, h.max * 0.9); w.get(x, 'Needs').hunger = 0.05; const B = w.get(x, 'Brain'); B.job = { type: 'Hunt', target: e }; __sb.select(e); return x;
});
let visto = 0; for (let k = 0; k < 45; k++) { await pag.evaluate(() => __sb.simulate(40)); const q = await pag.evaluate(() => { const w = __sb.world, e = A.folk().find(o => ['Stand', 'GrudgeHunt'].includes(w.get(o, 'Brain').job?.type)); return e == null ? null : { e, p: { ...w.get(e, 'Position') }, dice: w.get(e, 'Brain').label }; }); if (q && !visto++) { console.log('pelea:', q.dice); await foto('pelea', q.p.x, q.p.y, 8); } }
console.log('lobo:', JSON.stringify(await pag.evaluate(x => ({ vive: __sb.world.has(x, 'Health') && !__sb.world.has(x, 'Carcass'), agravios: A.town().grudges ?? [], hacen: A.state().hacen }), lobo)));
await pag.evaluate(() => { __sb.select(A.town().storage); }); await foto('boca', c[0], c[1], 6);
for (const k of ['forge', 'stele', 'cellar', 'hut']) { const e = await pag.evaluate(k => { const e = A.built(k)[0] ?? null; __sb.select(e); return e; }, k); if (e != null) { const p = await lugar(e); await foto(k, p[0], p[1], 6); } }
await pag.evaluate(() => __sb.select(A.folk()[0])); { const p = await lugar(await pag.evaluate(() => A.folk()[0])); await foto('ficha', p[0], p[1], 8); }
const ab = await pag.evaluate(() => { const a = A.state(), s = __sb.snapshot(), t0 = performance.now(), ok = __sb.load(s), b = A.state(); return { ok, igual: JSON.stringify({ ...a, hacen: 0 }) === JSON.stringify({ ...b, hacen: 0 }), a, b }; });
ver(ab.igual, 'guardar y abrir deja todo igual', ab.igual ? '' : JSON.stringify([ab.a, ab.b])); await pag.evaluate(() => __sb.simulate(200));
await pag.evaluate(() => A.until(14));
const m = await pag.evaluate(() => { const w = __sb.world, e = A.folk()[0]; w.get(e, 'Health').hp = 0; w.get(e, 'Health').cause = 'prueba'; __sb.simulate(60); return { e, cuerpo: w.has(e, 'Carcass'), hay: w.has(e, 'Position') }; });
ver(m.cuerpo || !m.hay, 'el que muere deja su cuerpo', JSON.stringify(m)); if (m.hay) { const p = await lugar(m.e); await pag.evaluate(e => __sb.select(e), m.e); await foto('muerto', p[0], p[1], 8); }
await pag.evaluate(() => __sb.simulate(1500)); console.log(JSON.stringify(await pag.evaluate(() => A.state()))); console.log('crónica:', (await pag.evaluate(() => A.town().log.map(l => `${l.day}: ${l.text}`))).join('\n  '));
if (idioma) console.log('sin traducir:', await pag.evaluate(() => [...(window.__faltan ?? [])]));
await nav.close(); srv.close(); console.log(malo.length ? `\n${malo.length} cosas mal:\n${[...new Set(malo)].slice(0, 10).join('\n')}` : '\nTodo bien'); process.exit(malo.length ? 1 : 0);
