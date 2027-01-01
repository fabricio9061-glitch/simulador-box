// Dos pueblos de gente cerca, con corral: al primero le sobran animales y tiene hambre; al segundo le sobra comida. Mira si alguien arrea los animales y qué pasa.
//   node herramientas/arreo.mjs [semilla] [carpeta] [días]     CASO=muere: al que los lleva le pasa algo por el camino; CASO=carne: sin animales, al segundo le sobra carne de vaca, fresca y seca. Deja camino.json y corral.json, para abrirlas y mirar.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', sale = '/tmp/arreo', dias = '1.5'] = process.argv.slice(2), CASO = process.env.CASO ?? 'hambre';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, locale: 'es' });
pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 700))); pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) console.log('CONSOLA', m.text()); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const pre = await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, c = []; S.clock.speed = 0; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
  for (let y = 10; y < g.h - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 90) c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const A = c[0], B = c.filter(q => { const d = Math.hypot(q[1] - A[1], q[2] - A[2]); return d > 42 && d < 70; })[0]; if (!B) return 'sin lugar';
  for (const [, x, y] of [A, B]) for (let i = 0; i < 12; i++) S.summon(x + i % 6 - 3, y + (i / 6 | 0) - 2);
  const towns = () => [S.village, ...(S.village?.rivals ?? []), ...(S.village?.colonies ?? [])].filter((v, i, L) => v?.center && L.indexOf(v) === i);
  for (let i = 0; i < 5000 && !(towns().length > 1 && towns().every(v => S.world.get(v.storage, 'Structure')?.kind !== 'stash')); i++) S.simulate(1);
  const fam = f => performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/src/' + f)) ?? '/src/' + f;
  const { fitPen, penGate, penTiles } = await import(fam('world/pen-shape.js')), { BUILD } = await import(fam('world/build.js')), { detectPens } = await import(fam('world/ranch.js'));
  const M = window.__m = { towns, log: [] }, out = [];
  for (const v of towns().slice(0, 2)) {
    const [cx, cy] = v.center, L = []; for (let y = cy - 32; y <= cy + 32; y++) for (let x = cx - 32; x <= cx + 32; x++) if (Math.hypot(x - cx, y - cy) > 8) L.push([Math.hypot(x - cx, y - cy), x, y]); L.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of L) { const f = fitPen(g, x, y, undefined, 40, true) ?? fitPen(g, x, y, undefined, 40, 'tiny'); if (!f) continue; const q = penGate(f, x, y, v.center), t = penTiles(g, f, x, y), gate = (y + q[1]) * W + x + q[0]; for (const i of [...t.inside, ...t.ring]) { g.tree[i] = 0; g.bush[i] = 0; } for (const i of t.ring) { g.built[i] = i === gate ? BUILD.GATE : BUILD.FENCE; g.maker[i] = (v.id ?? 0) + 1; } g.buildVersion++; v.corral = t.inside; break; }
    out.push([v.id ?? 0, v.center, !!v.corral, S.world.get(v.storage, 'Structure')?.kind]);
  }
  detectPens(g); return { tick: S.clock.tick, out };
});
console.log(JSON.stringify(pre)); if (typeof pre === 'string') process.exit(1);
await pag.evaluate(async CASO => {
  const { spawnAnimal } = await import('/src/entities/spawn.js'), { makeRng } = await import('/src/core/rng.js'), rng = makeRng(7);
  const S = __sb, w = S.world, [a, b] = __m.towns(), W = S.grid.w, put = (v, L) => L.forEach((s, k) => { const i = v.corral[(k * 3 + 1) % v.corral.length]; const c = spawnAnimal(w, rng, s, i % W, (i / W) | 0, { ageFrac: 0.3 + k * 0.01, sex: k % 2 ? 'M' : 'F' }); w.add(c, 'Livestock', { milk: 0, led: false, penned: true }); });
  __m.a = a; __m.b = b; if (!CASO) { put(a, ['sheep', 'sheep', 'sheep', 'sheep', 'sheep', 'cow', 'cow']); put(b, ['chicken']); }
  const inv = v => w.get(v.storage, 'Inventory'); Object.assign(inv(a).items, { wheat: 0, berries: 6, wood: 30, stone: 30, wool: 20, bread: 0, meat: 0 }); Object.assign(inv(b).items, { ...(CASO ? { wheat: 20, cowMeat: 40, cowDry: 30 } : { wheat: 90, bread: 50, carrot: 40 }), wool: 0 });
  __m.stock = () => [a, b].map(v => Object.fromEntries(Object.entries(inv(v)?.items ?? {}).filter(([k, n]) => n > 0 && ['wheat', 'bread', 'carrot', 'wool', 'wood', 'stone', 'berries', 'cowMeat', 'cowDry'].includes(k))));
}, CASO === 'carne');
await pag.evaluate(async () => { const S = __sb; for (const v of [__m.a, __m.b]) { v.market ??= {}; } const o = __m.b, M = __m.a; M.market[o.id ?? 0] = { at: S.clock.tick, p: 12, items: { ...S.world.get(o.storage, 'Inventory').items } }; });
await pag.evaluate(() => { const S = __sb, w = S.world, kill = () => { for (const e of [...w.query('Species', 'Health')]) if (['lion', 'bear', 'wolf', 'jaguar', 'fox', 'boar', 'viper', 'cobra', 'croc', 'crocodile', 'gorilla', 'elephant'].includes(w.get(e, 'Species').id) && !w.has(e, 'Carcass')) w.destroy(e); }; kill(); while (S.clock.tick % 900 < 880 || ![0, 1].includes(Math.floor(S.clock.tick % 3600 / 900))) S.simulate(10); });   // sin fieras: se mira el trato, no la suerte; hasta la media mañana, que es cuando deciden salir
fs.writeFileSync(path.join(sale, 'escena.json'), await pag.evaluate(() => __sb.snapshot()));
const guarda = async n => { if (!guarda[n]) { guarda[n] = 1; fs.writeFileSync(path.join(sale, n + '.json'), await pag.evaluate(() => __sb.snapshot())); } };   // para mirarlo de cerca después
let last = '', dead = false;
for (let k = 0; k < +dias * 3600 / 20; k++) {
  const r = await pag.evaluate(() => { const S = __sb, w = S.world; S.simulate(20); const e = __m.a.caravan?.trader, b = e != null && w.get(e, 'Brain'), T = b && b.trade, P = o => { const p = w.get(o, 'Position'); return p ? [p.x.toFixed(1), p.y.toFixed(1)].join() : 'x'; };
    return { t: S.clock.tick, e, ph: T?.phase, job: b && b.job?.type, label: b && b.job?.label, herd: T?.herd?.map(c => P(c) + (w.get(c, 'Livestock')?.led ? '*' : '')), at: e != null && P(e), got: T?.got, bag: T?.bag }; });
  const key = `${r.ph}|${r.label}`; if (key !== last) { last = key; console.log(JSON.stringify(r)); }
  if (r.ph === 'visit' && r.herd?.length && /^Yendo a comerciar/.test(r.label ?? '')) await guarda('camino'); if (r.ph === 'pen') await guarda('corral');
  if (CASO === 'muere' && !dead && r.ph === 'visit' && r.herd?.length) { dead = true; await pag.evaluate(e => { __sb.world.get(e, 'Health').hp = 0; }, r.e); }
}
console.log(JSON.stringify(await pag.evaluate(() => { const w = __sb.world, N = v => [...w.query('Livestock', 'Species')].filter(c => { const p = w.get(c, 'Position'), q = __sb.grid.pen[Math.floor(p.y) * __sb.grid.w + Math.floor(p.x)]; return q >= 0 && v.corral.includes(Math.floor(p.y) * __sb.grid.w + Math.floor(p.x)); }).map(c => w.get(c, 'Species').id); return { a: N(__m.a), b: N(__m.b), led: [...w.query('Livestock')].filter(c => w.get(c, 'Livestock').led).length, stock: __m.stock(), log: [__m.a, __m.b].map(v => (v.log ?? []).slice(-8).map(l => l.text)), deals: __m.a.deals, eth: __sb.grid.eth?.arreo }; }), null, 1));
await nav.close(); srv.close();
