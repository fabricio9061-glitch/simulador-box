// Como isla-chica.mjs, y además cuenta en qué se les va el día y por qué una casa marcada no avanza (sucia, sin madera, o lista y sin que nadie la levante).
//   node herramientas/casas-frenos.mjs SEMILLA DIAS carpeta [gente=4] [cuál isla=0, o «grande»]     RAIZ=otra carpeta prueba otra versión.
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '11', dias = '5', sale = '/tmp/chica', gente = '4', cual = '0', forma = '1', tam = '1'] = process.argv.slice(2);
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
if (dias === 'mira') { console.log(semilla, [...islas].map(l => `${l.n} casillas ${l.t} árboles ${JSON.stringify(l.bio)} (${l.x},${l.y})`).join('\n')); await nav.close(); srv.close(); process.exit(); }
const isla = cual === 'grande' ? [...islas].at(-1) : islas.filter(l => l.n >= 150 && l.n <= 900 && l.t > 30)[+cual]; if (!isla) { console.log('sin isla chica'); process.exit(1); }
console.log('isla', JSON.stringify(isla));
await pag.evaluate(([{ x, y }, n]) => { const g = __sb.grid, free = []; for (let r = 0; r < 12 && free.length < n; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && free.length < n && g.inside(x + a, y + b) && g.passable(x + a, y + b)) free.push([x + a, y + b]); for (const f of free) __sb.summon(...f); }, [isla, +gente]);
await pag.evaluate(async () => {
  const H = await import('/src/world/housing.js?v=' + (document.documentElement.innerHTML.match(/main\.js\?v=(\d+)/) ?? [])[1]).catch(() => import('/src/world/housing.js'));
  const S = __sb, N = window.__n = { hitos: {}, jobs: {}, errs: {} }, day = () => +(S.clock.tick / 3600).toFixed(2), hito = k => { N.hitos[k] ??= day(); };
  N.look = () => {
    const w = S.world, g = S.grid;
    for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); hito(`${s.name ?? s.kind}`); }
    for (const i of g.planList) hito('marca ' + g.plan[i]);
    for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), k = b.asleep ? 'dormir' : b.job?.type ?? 'nada'; N.jobs[k] = (N.jobs[k] ?? 0) + 1; if (w.has(e, 'Pregnancy')) hito('embarazo'); if (w.get(e, 'Age').ticks < 3600) hito('nace'); }
  };
  N.ph = {}; N.H = {}; N.last = new Map(); N.ends = {};
  const look0 = N.look; N.look = () => { look0();
    const w = S.world, g = S.grid, t = S.clock.tick, D = N.ph[Math.floor(t / 3600)] ??= {};
    for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job, walk = (w.get(e, 'Mover')?.path?.length ?? 0) > 0, k = b.asleep ? 'DORMIDO' : (j?.type ?? 'nada') + (j?.phase ? ':' + j.phase : '') + (walk ? ' >' : ''); D[k] = (D[k] ?? 0) + 1;
      const L = N.last.get(e); if (L && L.j !== j) { const q = (N.ends[L.type] ??= {}), nk = j?.type ?? 'nada'; q[nk] = (q[nk] ?? 0) + 1; } if ((!L || L.j !== j) && j?.type === 'Uproot' && j.tile >= 0) { const k = (S.village?.stumps ?? []).indexOf(j.tile), c = k < 0 ? 'fuera' : k < S.village.clutterWorks ? 'obra' : k < S.village.clutterBlock ? 'campo/otra' : 'resto', q = ((N.up ??= {})[c + ' ' + j.what] ??= [0, 0, 0]); q[0]++; q[1] += w.get(e, 'Mover').path.length; q[2] += Math.hypot(j.tile % g.w - S.village.center[0], (j.tile / g.w | 0) - S.village.center[1]); } if (!L || L.j !== j) N.last.set(e, { j, type: j?.type }); }
    for (const i of g.planList) if (g.plan[i] === 4) { const h = N.H[i] ??= { marca: day(), suc: 0, mad: 0, ocup: 0, n: 0, suc0: null }; let c = 0; for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) { const q = i + dy * g.w + dx; if (g.tree[q] || g.bush[q] || g.treeCutUntil[q]) c++; } h.suc0 ??= c; h.n++; if (c) h.suc++; else { h.limpia ??= day(); if (g.planHave[i] >= 6) { h.llena ??= day(); if (g.planReserved.has(i)) h.ocup++; else h.solo = (h.solo ?? 0) + 1; } else h.mad++; } h.ult = day(); }
  };
  N.idle = {}; N.ex = [];
  const look1 = N.look; N.look = () => { look1(); const w = S.world, g = S.grid, v = S.village; if (!v?.huts) return; const L = g.planList.filter(i => g.plan[i] === 4); if (!L.length) return;
    const it = w.get(v.storage, 'Inventory')?.items ?? {}; const clean = L.filter(i => { for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) { const q = i + dy * g.w + dx; if (g.tree[q] || g.bush[q] || g.treeCutUntil[q]) return false; } return !g.planReserved.has(i); });
    const st = !clean.length ? 'todo ocupado o sucio' : (it.wood ?? 0) - (v.hoeWood ?? 0) < 1 ? 'limpia SIN madera' : 'limpia CON madera'; const D = N.idle[st] ??= { n: 0 }; D.n++;
    for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.asleep) { D.dorm = (D.dorm ?? 0) + 1; continue; } const k = b.job?.type ?? 'nada'; D[k] = (D[k] ?? 0) + 1; if (st === 'limpia CON madera' && S.clock.tick % 200 === 0) N.ex.push([day(), b.task, w.get(e, 'Home').hut != null ? 'techo' : 'sin', v.lowFood, JSON.stringify(b.why), b.cooldown?.Build > S.clock.tick ? 'COOL' : '', g.planFar ? [...g.planFar].filter(([i, t]) => t > S.clock.tick).length : 0].join(' ')); } };
  // Cada trabajo de despejar, talar, llevar y construir, de punta a punta: cuánto caminó, cuánto trabajó y qué vino después.
  N.viajes = []; N.sustos = [];   // de qué se escapó el que iba a una obra
  const T0 = new Map();
  N.sigue = () => { const w = S.world, g = S.grid, t = S.clock.tick;
    for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.asleep ? null : b.job, p = w.get(e, 'Position'); let q = T0.get(e);
      if (q && q.j !== j) { if (['Uproot', 'Chop', 'Build', 'Haul'].includes(q.r.k)) (N.prev ??= new Map()).set(e, q.r), N.viajes.push({ ...q.r, fin: t, sig: j?.type ?? (b.asleep ? 'dormir' : 'nada'), falta: q.j?.left ?? null, sirve: q.r.i >= 0 && q.r.k === 'Uproot' ? !(g.tree[q.r.i] || g.bush[q.r.i] || g.treeCutUntil[q.r.i]) : null }); q = null; }
      if (N.sustos && !q && j?.type === 'Flee' && N.prev?.get(e)) { const o = N.prev.get(e), k = b.scare?.k, c = k != null && w.has(k, 'Position') ? w.get(k, 'Position') : null; N.sustos.push({ t, e, iba: o.k, i: o.i, sp: c ? w.get(k, 'Species')?.id : null, job: c ? w.get(k, 'Brain')?.job?.type ?? (w.get(k, 'Brain')?.asleep ? 'duerme' : null) : null, d: c ? +Math.hypot(c.x - p.x, c.y - p.y).toFixed(1) : null, dLugar: c && o.i >= 0 ? +Math.hypot(c.x - o.i % g.w, c.y - (o.i / g.w | 0)).toFixed(1) : null, hace: N.ult?.get(e) ? t - N.ult.get(e) : null }); (N.ult ??= new Map()).set(e, t); }
      if (!q) N.prev?.delete(e);
      if (!q) { if (!j) { T0.delete(e); continue; } T0.set(e, q = { j, r: { e, t, k: j.type, i: j.tile ?? -1, x: +p.x.toFixed(1), y: +p.y.toFixed(1), anda: 0, trab: 0, herr: 0, planta: 0, largo: w.get(e, 'Mover').path.length, obra: j.type === 'Uproot' ? (S.village?.stumps ?? []).indexOf(j.tile) < (S.village?.clutterWorks ?? 0) : null } }); }
      const m = w.get(e, 'Mover').path.length > 0; if (j.phase === 'tool') q.r.herr += 4; else if (j.phase === 'plant') q.r.planta += 4; else if (m) q.r.anda += 4; else q.r.trab += 4; } };
  N.run = n => { for (let i = 0; i < n; i++) { try { S.simulate(1); } catch (e) { const k = String(e.stack ?? e).slice(0, 300); N.errs[k] = (N.errs[k] ?? 0) + 1; } if (S.clock.tick % 20 === 0) N.look(); if (S.clock.tick % 4 === 0) N.sigue(); } };
  N.state = () => {
    const w = S.world, g = S.grid, v = S.village, vid = v?.id ?? 0, P = [...w.query('Person', 'Needs')].filter(e => !w.has(e, 'Carcass')); let farm = 0; for (const i of g.farmList) farm++;
    const it = v ? w.get(v.storage, 'Inventory')?.items ?? {} : {}, j = Object.entries(N.jobs).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, n]) => k + ' ' + n).join(', '); N.jobs = {};
    return { d: day(), gente: P.map(e => `${w.get(e, 'Sex').sex}${w.get(e, 'Family')?.partner != null ? '+' : ''}${w.has(e, 'Pregnancy') ? 'e' : ''} h${w.get(e, 'Needs').hunger.toFixed(1)}`).join(' '), casas: v?.huts?.length, camas: (v?.huts ?? []).reduce((s, h) => s + (w.get(h, 'Structure')?.beds ?? 0), 0), lugar: v ? !!H.hutSite(g, v) : null, planes: g.planList.length, campo: farm, arraigo: !!v?.rooted, cosas: Object.entries(it).map(([k, n]) => k + Math.floor(n)).join(' '), j };
  };
});
const D = [];
for (let d = 0; d < +dias * 2; d++) {
  for (let k = 0; k < 3; k++) await pag.evaluate(() => __n.run(600));
  const s = await pag.evaluate(() => __n.state()); D.push(s); console.log(JSON.stringify(s));
}
// Una foto del pueblo de cerca, qué casas quedaron pegadas y si algo quedó encimado.
const pueblo = await pag.evaluate(() => { const S = __sb, v = S.village, w = S.world; if (!v?.center) return null; const P = v.huts.filter(h => w.has(h, 'Structure')).map(h => w.get(h, 'Position')).map(p => [Math.floor(p.x), Math.floor(p.y)]); const c = S.cam, s = document.querySelector('.stage'), all = [v.center, ...P], mx = all.reduce((a, p) => a + p[0], 0) / all.length, my = all.reduce((a, p) => a + p[1], 0) / all.length; c.z = 6; c.x = s.clientWidth / 2 - mx * 6 * c.z; c.y = s.clientHeight / 2 - my * 6 * c.z; for (let i = 0; i < 160; i++) S.draw(); return { casas: P.length, pegadas: P.filter(a => P.some(b => a[1] === b[1] && Math.abs(a[0] - b[0]) === 4)).length, sitios: P, encimado: S.overlaps?.() }; });
console.log('pueblo', JSON.stringify(pueblo)); await pag.screenshot({ path: path.join(sale, `${semilla}-${cual}.png`) });
const ph = await pag.evaluate(() => ({ ph: __n.ph, H: __n.H, ends: __n.ends, up: __n.up, idle: __n.idle, ex: __n.ex, v: { moves: __sb.village?.moves, logs: (__sb.village?.log??[]).length } })); for (const d in ph.ph) { const t = Object.values(ph.ph[d]).reduce((a, b) => a + b, 0); console.log('DIA', d, Object.entries(ph.ph[d]).sort((a, b) => b[1] - a[1]).slice(0, 34).map(([k, n]) => k + ' ' + (100 * n / t).toFixed(1)).join(' | ')); } for (const k in ph.idle) console.log('##', k, Object.entries(ph.idle[k]).sort((a, b) => b[1] - a[1]).slice(0, 25).map(q => q.join(' ')).join(' | ')); console.log(ph.ex.filter((_, i) => i % Math.ceil(ph.ex.length / 40) === 0).join('\n')); console.log('SACAR', JSON.stringify(ph.up)); console.log('CASAS', JSON.stringify(ph.H)); for (const k of ['Build','Uproot','Chop','Haul','Evacuate']) console.log(k, JSON.stringify(ph.ends[k]));
const V = await pag.evaluate(() => __n.viajes), R = {}; for (const v of V) { const q = R[v.k + (v.k === 'Uproot' ? (v.obra ? ' obra' : ' resto') : '')] ??= { n: 0, sirvio: 0, anda: 0, andaEnVano: 0, trab: 0, herr: 0, planta: 0 }; q.n++; if (v.sirve) q.sirvio++; else if (v.sirve === false) q.andaEnVano += v.anda + v.herr; for (const k of ['anda', 'trab', 'herr', 'planta']) q[k] += v[k]; }
fs.writeFileSync(path.join(sale, `${semilla}-sustos.json`), JSON.stringify(await pag.evaluate(() => __n.sustos)));
for (const k in R) console.log('VIAJES', k, JSON.stringify(R[k])); fs.writeFileSync(path.join(sale, `${semilla}-viajes.json`), JSON.stringify(V));
const fin = await pag.evaluate(() => ({ hitos: __n.hitos, errs: __n.errs, log: (__sb.village?.log ?? []).map(l => l.text ?? l.t ?? JSON.stringify(l)) }));
fs.writeFileSync(path.join(sale, `${semilla}-${cual}.json`), JSON.stringify({ isla, D, ...fin, consola: errs })); fs.writeFileSync(path.join(sale, `${semilla}-${cual}-guardada.json`), await pag.evaluate(() => __sb.snapshot()));
console.log(JSON.stringify(fin.hitos), JSON.stringify(fin.errs), JSON.stringify(errs)); console.log(fin.log.slice(-25).join('\n'));
await nav.close(); srv.close();
