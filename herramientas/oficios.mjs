// ¿Cambian de oficio y no hacen nada? Cuenta los cambios de oficio por día, qué trabajos quedan a medias y por qué, y en qué se va el tiempo despierto.
//   node herramientas/oficios.mjs SEMILLA DIAS carpeta [gente=6] [cuál isla=grande]     RAIZ=otra carpeta prueba otra versión.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '11', dias = '5', sale = '/tmp/chica', gente = '6', cual = 'grande', forma = '1', tam = '1'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 1000, height: 700 }, locale: 'es' }), errs = {};
pag.on('pageerror', e => { const k = String(e.stack ?? e).slice(0, 400); errs[k] = (errs[k] ?? 0) + 1; });
await pag.addInitScript(d => { window.claude = { hot: { data: d } }; }, { seed: +semilla, shape: +forma, size: +tam });
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const islas = await pag.evaluate(() => {
  const S = __sb, g = S.grid, W = g.w, seen = new Uint8Array(W * g.h), L = []; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  for (let i = 0; i < W * g.h; i++) {
    if (seen[i] || !g.terrainPassable(i % W, i / W | 0)) continue;
    const q = [i]; seen[i] = 1; const bio = {}; let t = 0;
    for (let k = 0; k < q.length; k++) { const j = q[k], x = j % W, y = j / W | 0; bio[S.map.bio[j]] = (bio[S.map.bio[j]] ?? 0) + 1; if (g.tree[j]) t++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.inside(x + a, y + b) && !seen[j + b * W + a] && g.terrainPassable(x + a, y + b)) { seen[j + b * W + a] = 1; q.push(j + b * W + a); } }
    if (q.length < 150) continue;
    let best = null; for (const j of q) { const x = j % W, y = j / W | 0; let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b)) n++; if (!best || n > best[0]) best = [n, x, y]; }
    L.push({ n: q.length, t, bio, x: best[1], y: best[2] });
  }
  return window.__i = L.sort((a, b) => a.n - b.n);
});
const isla = cual === 'grande' ? [...islas].at(-1) : islas.filter(l => l.n >= 150 && l.n <= 900 && l.t > 30)[+cual]; if (!isla) { console.log('sin isla chica'); process.exit(1); }
console.log('isla', JSON.stringify(isla));
await pag.evaluate(([{ x, y }, n]) => { const g = __sb.grid, free = []; for (let r = 0; r < 12 && free.length < n; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && free.length < n && g.inside(x + a, y + b) && g.passable(x + a, y + b)) free.push([x + a, y + b]); for (const f of free) __sb.summon(...f); }, [isla, +gente]);
await pag.evaluate(() => {
  const S = __sb, N = window.__n = { cambios: [], trab: [], T: {}, errs: {} }, last = new Map(), job = new Map();
  const TAREA = new Set(['Honey', 'Uproot', 'Woodland', 'FishShore', 'FishBoat', 'Craft', 'Shear', 'CollectEgg', 'Upgrade', 'Forage', 'PickFruit', 'PlantOrchard', 'Farm', 'Manure', 'Build', 'Chop', 'Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal', 'DigClay', 'Tame', 'Feed', 'Fodder', 'WaterHerd', 'Milk', 'Butcher', 'Haul', 'HuntGame', 'LeanTo', 'FirstWork', 'StockHome', 'Unpack']);
  const OCIO = new Set(['Wander', 'Leisure', 'Loaf', 'nada']);
  const mira = () => {
    const w = S.world, t = S.clock.tick;
    for (const e of w.query('Person', 'Brain')) {
      const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), L = last.get(e);
      if (b.task && L && L !== b.task) N.cambios.push([t, e, L, b.task, b.job?.type ?? null]);
      if (b.task) last.set(e, b.task);
      const j = b.job, q = job.get(e), anda = w.get(e, 'Mover').path.length > 0;
      if (q && q.j !== j) { const fin = j ? 'cortado' : (b.cooldown?.[q.k] ?? 0) >= t + 55 ? 'fallo' : 'termino';
        if (TAREA.has(q.k)) N.trab.push({ e, k: q.k, t0: q.t, t, anda: q.anda, hace: q.hace, fase: q.fase, fin, por: j?.type ?? null, antes: q.task, ahora: b.task });
        job.delete(e); }
      if (j && !(q && q.j === j)) job.set(e, { j, k: j.type, t, task: b.task, anda: 0, hace: 0 });
      const z = job.get(e); if (z) { anda ? z.anda++ : z.hace++; z.fase = j.phase; }
      const k = b.asleep ? 'DORMIR' : j?.type ?? 'nada', c = k === 'DORMIR' ? k : TAREA.has(k) ? (anda ? 'trabajo: camina' : 'trabajo: hace') : OCIO.has(k) ? 'ocio' : k;
      N.T[c] = (N.T[c] ?? 0) + 1;
    }
  };
  N.run = n => { for (let i = 0; i < n; i++) { try { S.simulate(1); } catch (x) { const k = String(x.stack ?? x).slice(0, 300); N.errs[k] = (N.errs[k] ?? 0) + 1; } mira(); } };
});
for (let i = 0; i < +dias * 6; i++) await pag.evaluate(() => __n.run(600));
const R = await pag.evaluate(() => { const w = __sb.world, v = __sb.village; return { ...__n, run: 0, vivos: [...w.query('Person')].length, casas: v?.huts?.filter(h => w.has(h, 'Structure')).length, comida: w.get(v?.storage, 'Inventory')?.items }; });
const pd = +dias * +gente, cuenta = (L, f) => Object.entries(L.reduce((a, x) => { const k = f(x); a[k] = (a[k] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]), txt = L => L.map(([k, n]) => `${k} ${n}`).join(', ');
console.log(`isla ${semilla}, ${gente} personas, ${dias} días; quedan ${R.vivos}, casas ${R.casas}, almacén ${JSON.stringify(R.comida)}`);
console.log(`cambios de oficio por persona y día: ${(R.cambios.length / pd).toFixed(1)}; vuelve al de antes en menos de medio día: ${R.cambios.filter((c, i) => R.cambios.slice(i + 1).some(d => d[1] === c[1] && d[3] === c[2] && d[0] - c[0] < 1800)).length} de ${R.cambios.length}`);
console.log(' ', txt(cuenta(R.cambios, c => `${c[2]}>${c[3]}`).slice(0, 12)));
const F = f => R.trab.filter(x => x.fin === f), cort = F('cortado');
console.log(`trabajos ${R.trab.length}: terminó ${F('termino').length}, no pudo ${F('fallo').length}, cortado ${cort.length} (con oficio cambiado en el medio ${cort.filter(x => x.antes !== x.ahora).length})`);
console.log('  cortado por:', txt(cuenta(cort, x => x.por).slice(0, 16)));
const tr = new Set(R.trab.map(x => x.k)), otro = cort.filter(x => tr.has(x.por));
console.log(`  por otro trabajo ${otro.length}: caminado en vano ${otro.reduce((a, x) => a + x.anda, 0)} pasos;`, txt(cuenta(otro, x => `${x.k}>${x.por}`).slice(0, 14)));
console.log('  no pudo:', txt(cuenta(F('fallo'), x => x.k).slice(0, 10)));
const tot = Object.values(R.T).reduce((a, b) => a + b, 0); console.log('tiempo %:', Object.entries(R.T).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, n]) => `${k} ${(n / tot * 100).toFixed(1)}`).join(', '));
console.log('errores', JSON.stringify(R.errs), JSON.stringify(errs));
fs.writeFileSync(path.join(sale, `oficios-${semilla}-${gente}.json`), JSON.stringify(R)); await nav.close(); srv.close();
