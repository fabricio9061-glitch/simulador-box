// Deja vivir solos a pueblos grandes durante muchos días y mira cuatro cosas: si el monte aguanta, si los chicos llegan a grandes, si las mentiras juntan demasiada bronca
// contra uno solo y cómo salen las elecciones.
//   node herramientas/pueblos-grandes.mjs [semilla] [días] [carpeta] [human:40,orc:24] [separación=45] [partida guardada para seguir]
// Deja SEMILLA.json (se reescribe cada día) y una partida guardada cada cuatro días (SEMILLA-diaN.json); para seguir desde una, SEMILLA.json tiene que estar en la misma carpeta.
// Para que un chico llegue a grande hacen falta 20 días y 6 de embarazo: con menos de 32 días no se ve casi ninguno. RAIZ=otra carpeta prueba otra versión.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', dias = '40', sale = '/tmp/grandes', grupos = 'human:40,human:30', sep = '45', desde] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, locale: 'es' }), consola = {}, archivo = path.join(sale, `${semilla}.json`);
pag.on('pageerror', e => { const k = String(e.stack ?? e).slice(0, 500); consola[k] = (consola[k] ?? 0) + 1; }); pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) consola[m.text()] = (consola[m.text()] ?? 0) + 1; });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde) await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
const antes = desde ? JSON.parse(fs.readFileSync(archivo, 'utf8')).M : null;
await pag.evaluate(async ([gs, sep, old]) => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  if (!old) {                                                            // los lugares con más tierra pareja, separados
    const g = S.grid, W = g.w, c = [], out = [];
    for (let y = 8; y < g.h - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]);
    for (const min of [sep, sep * 0.8, sep * 0.6, sep * 0.45]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min)) out.push([x, y]); }
    out.forEach(([x, y], k) => { const [r, n] = gs[k].split(':'); for (let i = 0; i < +n; i++) S.summon(x + i % 6 - 3, y + (i / 6 | 0) - 2, r === 'human' ? undefined : r); });
  }
  const [{ lifeStage }, { woodsOf }, { treeAt, ROT_TICKS }] = await Promise.all(['/src/entities/spawn.js', '/src/ai/jobs/forest-jobs.js', '/src/world/trees.js'].map(p => import(p)));
  const M = window.__m = old ?? { errs: {}, kids: {}, dead: [], log: [], made: {}, days: [], hate: [] }; const seen = new WeakSet(), last = {}, tick = () => S.clock.tick, day = () => +(tick() / 3600).toFixed(2);
  const towns = () => (S.village ? [S.village, ...(S.village.rivals ?? []), ...(S.village.colonies ?? [])].filter((v, i, L) => v?.center && L.indexOf(v) === i) : []), idOf = v => v.id ?? 0, nm = e => S.world.get(e, 'Person')?.name;
  const add = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; }, folk = () => [...S.world.query('Person', 'Health', 'Home')].filter(e => !S.world.has(e, 'Carcass'));
  if (old) for (const v of towns()) for (const n of v.log ?? []) seen.add(n);
  let tree = S.grid.tree.slice();
  M.run = n => { for (let i = 0; i < n; i++) try { S.simulate(1); } catch (e) { const k = String(e.stack ?? e).slice(0, 400); (M.errs[k] ??= { n: 0, d: day() }).n++; } };
  M.sample = () => {
    const w = S.world, now = new Set();
    for (const v of towns()) {
      for (const n of v.log ?? []) if (!seen.has(n)) { seen.add(n); M.log.push([day(), idOf(v), n.text]); }
      for (const f of v.talk ?? []) if (f.d?.made != null && !M.made[f.id]) M.made[f.id] = { d: day(), t: idOf(v), by: f.d.made, who: f.d.who, name: f.d.name };
    }
    for (const e of folk()) {
      now.add(e); const a = w.get(e, 'Age').ticks, n = w.get(e, 'Needs'), st = lifeStage(w, e);
      if (!last[e] && !M.kids[e] && a < 3600 && tick() > 3600) M.kids[e] = { b: day(), t: w.get(e, 'Home').village ?? 0, r: w.get(e, 'Person').race ?? 'human', n: nm(e) };
      if (M.kids[e] && st !== 'young' && !M.kids[e].up) M.kids[e].up = day();
      last[e] = { a: +(a / 3600).toFixed(1), st, h: +n.hunger.toFixed(2), s: +(n.thirst ?? 1).toFixed(2), hp: Math.round(w.get(e, 'Health').hp), job: w.get(e, 'Brain')?.label, t: w.get(e, 'Home').village ?? 0, n: nm(e) };
    }
    for (const e in last) if (!now.has(+e)) { const c = S.stats?.kin?.p?.[e]?.c ?? w.get(+e, 'Carcass')?.cause ?? w.get(+e, 'Health')?.cause ?? '?'; M.dead.push([day(), c, last[e]]); if (M.kids[e]) M.kids[e].dead = [day(), c]; delete last[e]; }
  };
  M.day = () => {
    const w = S.world, g = S.grid, L = folk(); let cut = 0, grew = 0, all = 0, young = 0, stump = 0;
    for (let i = 0; i < g.tree.length; i++) { if (tree[i] && !g.tree[i]) cut++; if (!tree[i] && g.tree[i]) grew++; if (g.tree[i]) all++; else if (g.treeCutUntil[i] - tick() > ROT_TICKS) stump++; else if (g.treeCutUntil[i] > tick()) young++; } tree = g.tree.slice();
    const v = towns().map(v => {
      const A = L.filter(e => (w.get(e, 'Home').village ?? 0) === idOf(v)), q = woodsOf(g, { center: v.center, coreR: v.coreR }, tick()), U = A.filter(e => lifeStage(w, e) !== 'young'), n = {}; for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if ((s.village ?? 0) === idOf(v)) add(n, s.kind); }
      // contra quién hay más bronca: cuántos grandes no lo soportan, y la suma de lo que le tienen
      const H = U.map(x => { let foes = 0, s = 0; for (const e of U) if (e !== x) { const o = w.get(e, 'Bonds')?.of[x] ?? 0; s += o; if (o <= -0.3) foes++; } return { e: x, n: nm(x), foes, s: +(s / Math.max(1, U.length - 1)).toFixed(2), inv: Object.values(M.made).filter(m => m.who === x).length }; }).sort((a, b) => b.foes - a.foes || a.s - b.s);
      const mean = H.reduce((s, h) => s + h.s, 0) / Math.max(1, H.length), it = w.get(v.storage, 'Inventory')?.items ?? {};
      return { id: idOf(v), r: v.race ?? 'human', n: A.length, kids: A.length - U.length, preg: A.filter(e => w.has(e, 'Pregnancy')).length, hun: +(A.reduce((s, e) => s + w.get(e, 'Needs').hunger, 0) / Math.max(1, A.length)).toFixed(2), hung: A.filter(e => w.get(e, 'Needs').hunger < 0.3).length, home: A.filter(e => w.get(e, 'Home').hut != null).length, wood: it.wood | 0, it: { ...it }, ks: n, field: [1, 2, 3, 4].map(f => g.farmList.filter(i => g.farm[i] === f && (g.maker[i] || 1) - 1 === idOf(v)).length), cattle: (g.pens ?? []).filter(p => Math.hypot(p.gate % g.w - v.center[0], (p.gate / g.w | 0) - v.center[1]) < 40).map(p => `${p.cows}/${p.cap}`), trees: q.trees, young: q.young, stumps: q.stumps.length, bare: +q.bare.toFixed(2), planted: v.greened ?? 0, rooted: v.rooted ?? 0, way: v.polity?.k, voted: v.polity?.votedAt != null ? +(v.polity.votedAt / 3600).toFixed(1) : null, lead: nm(v.race ? v.head : v.leader), appr: +(v.approval ?? 0).toFixed(2), top: H.slice(0, 3), mean: +mean.toFixed(2), foes: H.reduce((s, h) => s + h.foes, 0) };
    });
    const r = { d: day(), all, cut, grew, young, stump, swept: g.swept?.length ?? 0, eth: { ...g.eth }, v }; M.days.push(r); return r;
  };
}, [grupos.split(','), +sep, antes]);
const t0 = Date.now();
for (let d = 1; d <= +dias; d++) {
  for (let k = 0; k < 12; k++) await pag.evaluate(() => { for (let i = 0; i < 6; i++) { __m.run(50); __m.sample(); } });
  const r = await pag.evaluate(() => __m.day()), M = await pag.evaluate(() => JSON.parse(JSON.stringify(__m)));
  fs.writeFileSync(archivo, JSON.stringify({ semilla, grupos, M, consola }));
  if (Math.round(r.d) % 4 === 0) fs.writeFileSync(path.join(sale, `${semilla}-dia${Math.round(r.d)}.json`), await pag.evaluate(() => __sb.snapshot()));
  const K = Object.values(M.kids);
  console.log(`${semilla} d${r.d} ${(Date.now() - t0) / 1000 | 0}s árboles ${r.all} (-${r.cut} +${r.grew}, brotes ${r.young}, tocones ${r.stump}) nacidos ${K.length} vivos ${K.filter(k => !k.dead).length} grandes ${K.filter(k => k.up).length} muertos ${M.dead.length} inventos ${Object.keys(M.made).length} ·`, r.v.map(v => `${v.r}#${v.id} ${v.n}(${v.kids}ch ${v.preg}emb ${v.hung}hamb) campo ${v.field.join('/')} corral ${v.cattle.join(' ') || 'no'} molino ${v.ks.mill ? 'sí' : 'no'} trigo ${v.it.wheat | 0} pan ${v.it.bread | 0} semillas ${v.it.seeds | 0} casa ${v.home} madera ${v.wood} alrededor ${v.trees}+${v.young} toc ${v.stumps} plant ${v.planted} ${v.way} v${v.voted} ap${v.appr} bronca ${v.top.map(h => `${h.foes}${h.inv ? '!' : ''}`).join('/')}`).join(' | '), 'errores', Object.keys(M.errs).length + Object.keys(consola).length);
}
await nav.close(); srv.close();
