// Las puertas de corrales, empalizadas y murallas: arma una de cada clase, hace pasar a la gente de ida y de vuelta (también corriendo, de a dos y con una vaca atrás)
// y cuenta en cada paso si alguien quedó a través de una hoja cerrada o si se escapó algún animal. Saca fotos de cada momento.
// QUE=entra,sale: solo esos casos · SINFOTOS=1: sin fotos, más rápido.
//   node herramientas/portones.mjs [semilla] [carpeta]
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [semilla = '777', sale = '/tmp/portones'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 620 }, deviceScaleFactor: 1, locale: 'es' });
pag.on('pageerror', e => console.log('ERROR', String(e.stack ?? e).slice(0, 700))); pag.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) console.log('CONSOLA', m.text()); });
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
// Un corral de 7x5 con una puerta al sur y otra al este, y al lado un tramo de empalizada y otro de muralla con su puerta.
console.log(JSON.stringify(await pag.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, w = S.world; S.clock.speed = 0; const c = [];
  for (let y = 12; y < g.h - 12; y += 2) for (let x = 14; x < W - 14; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -11; a <= 11; a++) if (g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a]) && !g.height?.near[(y + b) * W + x + a]) n++; c.push([n, x, y]); }
  c.sort((a, b) => b[0] - a[0]); const [n, X, Y] = c[0], fam = f => performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/src/' + f)) ?? '/src/' + f;
  const { BUILD: B } = await import(fam('world/build.js')), { detectPens } = await import(fam('world/ranch.js')), { spawnAnimal } = await import(fam('entities/spawn.js')), { makeRng } = await import(fam('core/rng.js')), { findPath } = await import(fam('ai/pathfinding.js')), rng = makeRng(7);
  for (const e of [...w.query('Species', 'Health')]) w.destroy(e);
  for (let b = -8; b <= 8; b++) for (let a = -12; a <= 12; a++) { const i = (Y + b) * W + X + a; g.tree[i] = g.bush[i] = g.ore[i] = 0; g.built[i] = 0; } g.bushList = g.bushList.filter(i => g.bush[i]);
  const put = (a, b, k) => { g.built[(Y + b) * W + X + a] = k; };
  for (let a = -4; a <= 4; a++) { put(a, -3, B.FENCE); put(a, 3, B.FENCE); } for (let b = -3; b <= 3; b++) { put(-4, b, B.FENCE); put(4, b, B.FENCE); } put(0, 3, B.GATE); put(4, 0, B.GATE);
  for (let a = -11; a <= -7; a++) { put(a, -3, B.PALISADE); put(a, 3, B.WALL); } put(-9, -3, B.GATE); put(-9, 3, B.GATE);
  for (let b = -3; b <= 3; b++) put(9, b, B.WALL); put(9, 0, B.GATE);
  g.buildVersion = (g.buildVersion ?? 0) + 1; detectPens(g);
  const P = (a, b) => [X + a, Y + b], beast = (s, a, b, pen) => { const e = spawnAnimal(w, rng, s, ...P(a, b), { ageFrac: 0.3, sex: 'F' }); if (pen) w.add(e, 'Livestock', { milk: 0, led: false, penned: true }); return e; };
  const pigs = [beast('pig', -2, 1, 1), beast('pig', 1, 1, 1), beast('sheep', 2, 0, 1), beast('cow', -2, -1, 1), beast('chicken', 0, 2, 1)];
  const seen = new Set(w.query('Person', 'Health')); S.summon(...P(0, 6)); S.summon(...P(1, 6)); const folk = [...w.query('Person', 'Health')].filter(e => !seen.has(e));
  const go = (e, a, b, run = false) => { const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), path = findPath(g, Math.floor(p.x), Math.floor(p.y), X + a, Y + b, { gates: true }); m.path = path ?? []; m.run = run; return !!path; };
  const at = (e, a, b) => { const p = w.get(e, 'Position'), m = w.get(e, 'Mover'); p.x = X + a + 0.5; p.y = Y + b + 0.5; m.path = []; m.vx = m.vy = 0; };
  const { movementSystem } = await import(fam('systems/movement.js')), { keepApart } = await import(fam('world/bodies-apart.js')), { penOf } = await import(fam('world/ranch.js'));
  window.__p = { X, Y, go, at, folk, pigs, beast, far: () => { for (const f of folk) at(f, -2 + folk.indexOf(f), 7); },
    step() { const t = ++S.clock.tick; g.tickNow = t; movementSystem(w, g, t); keepApart(w, g, t); let bad = 0; for (const e of w.query('Mover', 'Position')) { const p = w.get(e, 'Position'), i = Math.floor(p.y) * W + Math.floor(p.x); if (g.built[i] === B.GATE && !((g.doors?.get(i)?.k ?? 0) >= 0.95)) { const up = [W, -W].every(d => g.built[i + d]); if (Math.abs(up ? p.x % 1 - 0.47 : p.y % 1 + 0.35 - 0.625) < 0.2) bad++; } } return bad; },
    out: () => pigs.filter(e => penOf(g, w.get(e, 'Position')) < 0).length };
  return { n, X, Y, folk: folk.length, pens: g.pens.map(p => [p.tiles.length, p.gate % W - X, ((p.gate / W) | 0) - Y]) };
})));
const clip = { x: 250, y: 130, width: 400, height: 360 };
const foto = async (n, a, b, z = 11) => { await pag.evaluate(([a, b, z]) => { const s = document.querySelector('.stage'), c = __sb.cam, P = __p; document.querySelectorAll('#toast').forEach(t => { t.hidden = true; }); c.z = z; c.x = s.clientWidth / 2 - (P.X + a + 0.5) * 6 * z; c.y = s.clientHeight / 2 - (P.Y + b + 0.5) * 6 * z; }, [a, b, z]); await pag.waitForTimeout(350); await pag.screenshot({ path: path.join(sale, n + '.png'), clip }); };
// [nombre, desde, hasta, corre, mirando, fotos en estos pasos después de que la puerta se empieza a mover]
const CASOS = [['entra', [0, 6], [0, 0], 0, [0, 3]], ['sale', [0, 0], [0, 6], 0, [0, 3]], ['este-sale', [2, 0], [7, 0], 0, [4, 0]], ['este-entra', [7, 0], [1, 0], 0, [4, 0]], ['corre', [0, 7], [0, 0], 1, [0, 3]], ['empalizada', [-9, 0], [-9, -6], 0, [-9, -3]], ['muralla', [-9, 6], [-9, 0], 0, [-9, 3]], ['muralla-este', [7, 0], [12, 0], 0, [9, 0]], ['parado', [0, 0], [0, 3], 0, [0, 3]]];
const QUE = process.env.QUE?.split(',');
for (const [n, de, a, corre, ve] of CASOS) {
  if (QUE && !QUE.includes(n)) continue;
  await pag.evaluate(([de, a, corre]) => { const P = __p; P.far(); P.at(P.folk[0], ...de); P.go(P.folk[0], ...a, !!corre); }, [de, a, corre]);
  let bad = 0, t = 0, n0 = -1, shots = 0, prev = ''; const log = [];
  for (; t < 400; t++) {
    const r = await pag.evaluate(ve => { const P = __p, bad = P.step(), g = __sb.grid, D = g.doors?.get((P.Y + ve[1]) * g.w + P.X + ve[0]); return { bad, k: D ? +D.k.toFixed(2) : 0, shut: !!D?.shut, hand: D?.by === P.folk[0], going: __sb.world.get(P.folk[0], 'Mover').path.length }; }, ve);
    bad += r.bad; const st = !r.k ? 'cerrada' : r.k >= 1 ? 'abierta' : (r.shut ? 'cierra' : 'abre') + (r.k > 0.5 ? 2 : 1); if (r.k && n0 < 0) n0 = t;
    if (st !== prev) { log.push(`${t}:${st}${r.hand ? '(mano)' : ''}`); if (n0 >= 0 && !process.env.SINFOTOS) await foto(`${n}-${String(++shots).padStart(2, 0)}-${st}`, ...ve); prev = st; }
    if (!r.going && !r.k) break;
  }
  const end = await pag.evaluate(() => { const P = __p, p = __sb.world.get(P.folk[0], 'Position'); return [(p.x - P.X).toFixed(2), (p.y - P.Y).toFixed(2), 'afuera', P.out()]; });
  console.log(n, '| a través', bad, '| pasos', t, '|', log.join(' '), '|', end.join(' '));
}
// Dos que se cruzan, y una vaca de tiro.
console.log('dos', JSON.stringify(await pag.evaluate(() => { const P = __p, [a, b] = P.folk; P.at(a, 0, 0); P.at(b, 0, 6); P.go(a, 0, 6); P.go(b, 0, 0); let bad = 0, t = 0; for (; t < 500; t++) { bad += P.step(); if (!__sb.grid.doors.size && ![a, b].some(e => __sb.world.get(e, 'Mover').path.length)) break; } return { bad, t, y: [a, b].map(e => (__sb.world.get(e, 'Position').y - P.Y).toFixed(2)), afuera: P.out() }; })));
await pag.evaluate(() => { const P = __p, w = __sb.world; P.far(); P.at(P.folk[0], 0, 5); P.cow = P.beast('cow', 0, 7); w.add(P.cow, 'Livestock', { milk: 0, led: true, leader: P.folk[0] }); w.get(P.cow, 'Mover').gates = true; P.go(P.folk[0], 0, 0); });
{ let bad = 0, t = 0, prev = '', s = 0; const log = []; for (; t < 400; t++) {
  const r = await pag.evaluate(t => { const P = __p, w = __sb.world, g = __sb.grid; if (t % 12 === 0) { const q = w.get(P.folk[0], 'Position'), c = w.get(P.cow, 'Position'); if (Math.hypot(q.x - c.x, q.y - c.y) > 1.4) P.go(P.cow, Math.floor(q.x) - P.X, Math.floor(q.y) - P.Y); } const bad = P.step(), D = g.doors?.get((P.Y + 3) * g.w + P.X), c = w.get(P.cow, 'Position'); return { bad, k: D?.k ?? 0, shut: !!D?.shut, c: (c.y - P.Y).toFixed(2), move: w.get(P.cow, 'Mover').path.length }; }, t);
  bad += r.bad; const st = !r.k ? 'cerrada' : r.k >= 1 ? 'abierta' : r.shut ? 'cierra' : 'abre'; if (st !== prev) { log.push(`${t}:${st} vaca ${r.c}`); prev = st; } if (st === 'abierta' && +r.c < 3.9 && !s && !process.env.SINFOTOS) { s = 1; await foto('vaca', 0, 3); } if (t > 250 && !r.k) break; }
console.log('vaca | a través', bad, '|', log.join(' ')); }
// Diez personas entran y salen al azar por las dos puertas del corral, algunas corriendo; y una aparece justo en el medio de la puerta cerrada, como al abrir una partida.
console.log('muchos', JSON.stringify(await pag.evaluate(() => {
  const P = __p, S = __sb, w = S.world, g = S.grid; w.destroy(P.cow); const old = new Set(w.query('Person', 'Health')); for (let n = 0; n < 8; n++) S.summon(P.X - 3 + n, P.Y + 6);
  const L = [...w.query('Person', 'Health')], went = new Map(), still = new Map(); let bad = 0, pasos = 0, quieto = 0, r = 9; const rnd = n => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648 * n | 0;
  for (const e of L) w.get(e, 'Mover').path = [];
  for (let t = 0; t < 4000; t++) {
    for (const e of L) { const m = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (!m.path.length && rnd(20) === 0) { const inn = !went.get(e); went.set(e, inn); const [a, b] = inn ? [rnd(5) - 2, rnd(3) - 1] : rnd(2) ? [rnd(7) - 3, 5 + rnd(2)] : [6, rnd(5) - 2]; if (P.go(e, a, b, rnd(4) === 0)) pasos++; }
      const k = `${p.x.toFixed(2)},${p.y.toFixed(2)}`, q = still.get(e); still.set(e, q?.[0] === k && m.path.length ? [k, q[1] + 1] : [k, 0]); quieto = Math.max(quieto, still.get(e)[1]); }
    bad += P.step();
  }
  for (const e of L) P.at(e, -2, 7); for (let t = 0; t < 60; t++) P.step(); const cerradas = !g.doors.size; w.get(L[0], 'Position').x = P.X + 0.5; w.get(L[0], 'Position').y = P.Y + 3.275; const medio = P.step();
  return { gente: L.length, viajes: pasos, bad, quietoMax: quieto, afuera: P.out(), cerradas, medio };
})));
await foto('conjunto', -2, 0, 7);
await nav.close(); srv.close();
