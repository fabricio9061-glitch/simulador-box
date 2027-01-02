// Un pueblo con un corral recién cercado y animales adentro, sin bebedero ni comedero. Mira si la gente los hace y los mantiene llenos, y si los animales los usan.
//   MUNDO=archivo.json: sigue desde un mundo ya armado (el que deja al terminar). SECO=1: corral pelado, los dos hechos y vacíos, y los animales con sed y hambre, a las 7 de la mañana.
//   node herramientas/bebedero.mjs [semilla] [carpeta] [días]     SIN=1: nadie llena nada (se queda el corral solo), para ver qué pasa
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', sale = '/tmp/bebedero', dias = '2'] = process.argv.slice(2), SIN = !!process.env.SIN;
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, locale: 'es' });
pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 700))); pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) console.log('CONSOLA', m.text()); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (process.env.MUNDO) await pag.evaluate(t => { __sb.clock.speed = 0; __sb.load(t); __sb.clock.speed = 0; }, fs.readFileSync(process.env.MUNDO, 'utf8'));
else console.log(JSON.stringify(await pag.evaluate(async SIN => {
  const S = __sb, g = S.grid, W = g.w, w = S.world, c = []; S.clock.speed = 0;
  for (let y = 10; y < g.h - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const [, X, Y] = c[0]; for (let i = 0; i < 12; i++) S.summon(X + i % 6 - 3, Y + (i / 6 | 0) - 2);
  for (let i = 0; i < 5000 && !(S.village?.center && w.get(S.village.storage, 'Structure')?.kind !== 'stash'); i++) S.simulate(1);
  const fam = f => performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/src/' + f)) ?? '/src/' + f, v = S.village;
  const { fitPen, penGate, penTiles } = await import(fam('world/pen-shape.js')), { BUILD } = await import(fam('world/build.js')), { detectPens } = await import(fam('world/ranch.js')), { spawnAnimal } = await import(fam('entities/spawn.js')), { makeRng } = await import(fam('core/rng.js')), rng = makeRng(7);
  const [cx, cy] = v.center, L = []; for (let y = cy - 32; y <= cy + 32; y++) for (let x = cx - 32; x <= cx + 32; x++) if (Math.hypot(x - cx, y - cy) > 8) L.push([Math.hypot(x - cx, y - cy), x, y]); L.sort((a, b) => a[0] - b[0]);
  let pen = null; for (const [, x, y] of L) { const f = fitPen(g, x, y, undefined, 40, true); if (!f) continue; const q = penGate(f, x, y, v.center), t = penTiles(g, f, x, y), gate = (y + q[1]) * W + x + q[0]; for (const i of [...t.inside, ...t.ring]) { g.tree[i] = 0; g.bush[i] = 0; } for (const i of t.ring) { g.built[i] = i === gate ? BUILD.GATE : BUILD.FENCE; g.maker[i] = (v.id ?? 0) + 1; } g.buildVersion++; pen = t.inside; break; }
  detectPens(g); const all = ['pig', 'pig', 'pig', 'cow', 'sheep', 'chicken'].map((s, k) => { const i = pen[(k * 3 + 1) % pen.length], e = spawnAnimal(w, rng, s, i % W, (i / W) | 0, { ageFrac: 0.3 + k * 0.01, sex: k % 2 ? 'M' : 'F' }); w.add(e, 'Livestock', { milk: 0, led: false, penned: true }); return e; });
  Object.assign(w.get(v.storage, 'Inventory').items, { wood: 20, wheat: 30, berries: 40, bread: 20 });
  if (SIN) for (const e of [...w.query('Person', 'Health')]) w.destroy(e);
  for (const e of [...w.query('Species', 'Health')]) if (['lion', 'bear', 'wolf', 'jaguar', 'fox', 'boar', 'viper', 'cobra', 'crocodile', 'gorilla', 'elephant'].includes(w.get(e, 'Species').id)) w.destroy(e);
  window.__b = { pen, all, v, t0: S.clock.tick }; return { tick: S.clock.tick, center: v.center, pen: pen.length, pozo: v.well ?? null };
}, SIN)));
await pag.evaluate(async ([SECO, SIN]) => {
  const S = __sb, g = S.grid, w = S.world, all = [...w.query('Livestock', 'Health')]; window.__b = { v: S.village, all, t0: S.clock.tick }; S.simulate(60);
  const P = g.pens.find(p => p.cows); if (!P) return; window.__b.pen = P.tiles;
  if (SIN) for (const e of [...w.query('Person', 'Health')]) w.destroy(e);
  if (SECO) { while (S.clock.hour < 7 || S.clock.hour > 8) S.clock.tick += 20; for (const e of w.query('Person', 'Needs')) Object.assign(w.get(e, 'Needs'), { sleep: 1, hunger: 1 }); for (const t of g.troughs ?? []) t.v = 0;
    const fam = f => performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/src/' + f)) ?? '/src/' + f, { finishPlan } = await import(fam('world/build.js'));
    for (const i of P.tiles) { g.grass[i] = 0; if (g.plan[i] >= 21) finishPlan(g, i); } for (const e of all) { const n = w.get(e, 'Needs'); n.thirst = 0.28; n.hunger = 0.5; } }
}, [!!process.env.SECO, SIN]);
if (process.env.DBG) { console.log(JSON.stringify(await pag.evaluate(async () => { const S = __sb, g = S.grid, w = S.world, fam = f => performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/src/' + f)) ?? '/src/' + f;
  const T = await import(fam('world/troughs.js')), R = await import(fam('world/ranch.js')), v = S.village, pens = R.pensOf(g, v); const jobs = {}, cds = []; window.__dbg = [];
  for (let k = 0; k < 160; k++) { S.simulate(5); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job?.type; jobs[j] = (jobs[j] ?? 0) + 1; if (b.cooldown?.WaterHerd || b.cooldown?.Fodder) cds.push([e, b.cooldown.WaterHerd, b.cooldown.Fodder]); } }
  return { dbg: window.__dbg, tick: S.clock.tick, hour: S.clock.hour, center: v.center, pens: pens.length, cows: pens.map(p => p.cows), low: T.lowTrough(w, g, pens, 'water', -1), tr: T.troughs(g), penAt: T.troughs(g).map(t => g.pen[t.i]), by: [...(g.troughBy ?? [])], jobs, cds: cds.slice(-5), dry: g.ranch.dry?.length, tasks: [...w.query('Person', 'Brain')].map(e => w.get(e, 'Brain').task) }; }))); await nav.close(); srv.close(); process.exit(); }
const foto = async (n, x, y, z = 9) => { if (foto[n]) return; foto[n] = 1; await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; document.querySelectorAll('#toast').forEach(t => { t.hidden = true; }); c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(400); await pag.screenshot({ path: path.join(sale, n + '.png') }); };
const seen = {}; let last = '';
for (let k = 0; k < +dias * 3600 / 10; k++) {
  const r = await pag.evaluate(() => { const S = __sb, w = S.world, g = S.grid, B = __b; S.simulate(10); const out = { t: S.clock.tick - B.t0, acts: [], tr: (g.troughs ?? []).map(t => `${t.k}:${t.v.toFixed(1)}${t.w > 0 ? '(' + t.w.toFixed(1) + ')' : ''}`).join(' '), at: (g.troughs ?? []).map(t => [t.i % g.w + 0.5, ((t.i / g.w) | 0) + 0.5]) };
    for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job, p = w.get(e, 'Position'); if (j?.type === 'WaterHerd' || j?.type === 'Fodder') out.acts.push([j.type, j.act ?? j.phase, j.label, p.x, p.y, p.dir, j.cow != null]); }
    B.was ??= new Map(); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job?.type, o = B.was.get(e); if (o !== j && (o === 'WaterHerd' || o === 'Fodder')) (out.left ??= []).push([e, o, '→', j, b.task, b.scores?.[o], b.scores?.[j], 'cd', b.cooldown?.[o] - S.clock.tick, w.get(e, 'Needs').hunger.toFixed(2)]); B.was.set(e, j); }
    for (const e of B.all) { const j = w.get(e, 'Brain')?.job, p = w.get(e, 'Position'); if (j?.tr != null && j.near?.ok && !w.get(e, 'Mover').path.length) out.acts.push([w.get(e, 'Species').id, j.type, j.label, p.x, p.y]); }
    out.plans = (g.planList ?? []).map(i => `p${g.plan[i]}:${g.planHave[i]}`).join(' ') + ` ${[...w.query('Person','Brain')].map(e=>(w.get(e,'Brain').task??'-').slice(0,2)+':'+w.get(e,'Brain').job?.type).join(' ')} lf${B.v.lowFood} h${S.clock.hour.toFixed(0)} madera ${w.get(B.v.storage, 'Inventory')?.items.wood}`; out.an = B.all.map(e => { const n = w.get(e, 'Needs'); return !n || w.has(e, 'Carcass') ? 'x' : `${w.get(e, 'Species').id.slice(0, 2)} s${n.thirst?.toFixed(2)} h${n.hunger.toFixed(2)}`; }).join(' '); return out; });
  for (const [a, b, l, x, y, dir, cow] of r.acts) { const key = `${a}-${b}${cow ? '-animal' : ''}`; if (!seen[key]) console.log(r.t, key, l); seen[key] = (seen[key] ?? 0) + 1; await foto(`${key}${dir === 'side' || !dir ? '' : '-' + dir}`, x, y); }
  if (r.left && process.env.VER) console.log(r.t, JSON.stringify(r.left));
  if (k % 30 === 0) console.log(r.t, '|', r.tr, r.plans, '|', r.an);
  if (r.at.length > 1 && k % 60 === 0 && k > 300) await foto('corral', r.at[0][0], r.at[0][1] + 1, 7);
}
console.log(JSON.stringify(seen)); console.log(JSON.stringify(await pag.evaluate(() => { const E = __sb.grid.eth ?? {}; return { bebedero: E.bebedero, comedero: E.comedero, log: (__b.v.log ?? []).slice(-14).map(l => l.text) }; })));
fs.writeFileSync(path.join(sale, 'mundo.json'), await pag.evaluate(() => __sb.snapshot()));
await nav.close(); srv.close();
