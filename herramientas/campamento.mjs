// El campamento que crece (carpa, choza, cabaña, casa de piedra) y el castillo aparte (src/world/castle.js).
//   node herramientas/campamento.mjs pasos [semilla] [carpeta]          pone cada etapa a mano, mira que nada se encime y saca una captura de cada una
//   node herramientas/campamento.mjs solo [semilla] [carpeta] [días=3]  un pueblo de 20 que empieza con casas y material, en una isla sin fieras: qué deciden y qué hacen solos
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = process.env.RAIZ ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [modo = 'pasos', semilla = '777', sale = '/tmp/campamento', dias = '3'] = process.argv.slice(2);
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' }, malo = new Map(), mal = (k, d = '') => malo.set(k, malo.get(k) ?? d);
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); fs.mkdirSync(sale, { recursive: true });
const nav = await pw.chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }); p.on('pageerror', e => mal(`error: ${String(e.stack ?? e).slice(0, 500)}`));
p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text() + m.location().url) && mal(`consola: ${m.text().slice(0, 400)}`));
await p.addInitScript(seed => { localStorage.setItem('simuladorbox.shaders', '0'); window.claude = { hot: { data: { seed } } }; }, +semilla);
await p.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 }).catch(() => { console.log('no abre', [...malo.keys()].join('\n')); process.exit(1); });
// Un pueblo con casas ya hechas, en el claro más grande.
const inicio = await p.evaluate(async ([gente, casas, calma]) => {
  const V = (document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/) ?? [''])[0], m = f => import(`/src/${f}.js${V}`), m0 = f => import(`/src/${f}.js`); const [H, B, R, C, P, K] = [await m0('world/housing'), await m0('world/build'), await m('world/raise-works'), await m('world/castle'), await m0('ai/pathfinding'), await m0('world/clearing')];
  const S = __sb, g = S.grid, w = S.world, W = g.w, b = S.map.bio; S.clock.speed = 0;
  let best = null; for (let y = 16; y < g.h - 16; y += 2) for (let x = 18; x < W - 18; x += 2) { let n = 0; for (let j = -14; j <= 14; j++) for (let i = -16; i <= 16; i++) { const k = (y + j) * W + x + i; if (g.inside(x + i, y + j) && g.passable(x + i, y + j) && [3, 4, 5, 6].includes(b[k])) n++; } if (!best || n > best[0]) best = [n, x, y]; }
  for (let k = 0; k < gente; k++) S.summon(best[1] + k % 5, best[2] + (k / 5 | 0)); S.simulate(5);
  const v = S.village, st = w.get(v.storage, 'Structure'); st.kind = 'camp'; st.name = 'Campamento'; g.blocked[v.center[1] * W + v.center[0]] = 1; g.buildVersion++;
  const box = w.get(v.storage, 'Inventory').items; Object.assign(box, { wood: 60, stone: 40, wheat: 120, berries: 80, bread: 40 });
  const now = (at, kind) => { B.placePlan(g, at[0], at[1], kind, v.id ?? 0); for (let dy = -4; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) R.strip(g, (at[1] + dy) * W + at[0] + dx, S.clock.tick); return R.buildNow(w, g, v, at[1] * W + at[0], S.clock.tick); };
  for (let k = 0; k < casas; k++) { const at = H.hutSite(g, v); if (at) now(at, B.BUILD.HUT); }
  if (calma) { const fiera = new Set(['lion', 'wolf', 'bear', 'jaguar', 'crocodile', 'hyena', 'cobra', 'viper', 'elephant']); for (const e of [...w.query('Species', 'Position')]) if (fiera.has(w.get(e, 'Species').id)) w.destroy(e); v.rooted = true; }
  window.X = { K, S, g, w, v, st, H, B, R, C, P, now, mira: (cx, cy, z = 5) => { const c = S.cam, s = document.querySelector('.stage'); c.z = z; c.x = s.clientWidth / 2 - cx * 6 * z; c.y = s.clientHeight / 2 - cy * 6 * z; for (let i = 0; i < 8; i++) S.draw(); } };
  return { casas: v.huts.length, centro: v.center, encimado: S.overlaps() };
}, modo === 'pasos' ? [10, 5] : [20, 11, 1]);
console.log(JSON.stringify(inicio));
const foto = async n => { await p.waitForTimeout(900); await p.screenshot({ path: `${sale}/${n}.png` }); };
if (modo === 'pasos') {
  for (const lv of [0, 1, 2, 3]) {
    const r = await p.evaluate(lv => {
      const { S, g, w, v, st, H, mira } = X;
      if (lv) { st.upgrade = { to: lv, have: {}, work: 0 }; v.upgrading = v.storage; H.finishUpgrade(w, g, v, v.storage); }
      S.simulate(120); mira(v.center[0], v.center[1], 7); return { nivel: lv, nombre: st.name, clase: st.kind, encimado: S.overlaps(), fuego: st.fireAt ?? null };
    }, lv);
    console.log(JSON.stringify(r)); if (r.clase !== 'camp') mal('dejó de ser campamento'); await foto(`campamento-${lv}`);
  }
  await p.evaluate(() => { const { S, v } = X; S.select(v.storage); }); await foto('ficha-campamento'); await p.evaluate(() => X.S.select(null));
  const c = await p.evaluate(() => {
    const { S, g, w, v, C, B, P, now, mira } = X, at = C.castleSite(g, v); if (!at) return null;
    now(at, B.BUILD.CASTLE); S.simulate(700); mira((at[0] + v.center[0]) / 2, (at[1] + v.center[1]) / 2 - 1, 5); const e = C.castleOf(w, v), s = e != null ? w.get(e, 'Structure') : null;
    return { at, why: at.why, e, viven: s?.owners.map(o => w.get(o, 'Person').name), corte: C.courtOf(w, v).map(o => w.get(o, 'Person').name), lider: v.leader != null ? w.get(v.leader, 'Person').name : null, encimado: S.overlaps(), paso: !!P.findPath(g, at[0], at[1] + 1, v.center[0], v.center[1] + 2, { adjacent: true, maxNodes: 9000 }), cuenta: v.log.slice(-6).map(l => l.text) };
  });
  console.log(JSON.stringify(c)); if (!c) mal('no encontró lugar para el castillo'); else { if (!c.paso) mal('no se llega al castillo'); await foto('castillo'); await p.evaluate(e => X.S.select(e), c.e); await foto('ficha-castillo');
    const cambio = await p.evaluate(() => { const { S, w, v, C } = X, e = C.castleOf(w, v), o = [...w.query('Person', 'Home')].find(q => (w.get(q, 'Home').village ?? 0) === (v.id ?? 0) && !C.courtOf(w, v).includes(q) && w.get(q, 'Age').ticks > 4 * 3600); const was = v.leader; w.remove(was, 'Leader'); v.leader = o; w.add(o, 'Leader', { rank: 'leader' }); X.H.rehome(w, v); return { antes: w.get(was, 'Person').name, ahora: w.get(o, 'Person').name, viven: w.get(e, 'Structure').owners.map(q => w.get(q, 'Person').name), sinCama: [...w.query('Person', 'Home')].filter(q => w.get(q, 'Home').hut == null).length }; });
    console.log('cambio de líder', JSON.stringify(cambio)); }
} else {
  const t0 = Date.now();
  // AVANCE=22: la obra del castillo arranca marcada y con esa piedra puesta, para ver en un rato cómo la terminan ellos.
  if (process.env.AVANCE) console.log('obra marcada', JSON.stringify(await p.evaluate(n => { const { S, g, v, B, R, C } = X, at = C.castleSite(g, v); if (!at) return null; for (let y = -4; y <= 2; y++) for (let x = -3; x <= 3; x++) R.strip(g, (at[1] + y) * g.w + at[0] + x, S.clock.tick); B.placePlan(g, at[0], at[1], B.BUILD.CASTLE, v.id ?? 0); g.planHave[at[1] * g.w + at[0]] = n; return at; }, +process.env.AVANCE)));
  for (let d = 0; d < +dias * 2; d++) {
    const r = await p.evaluate(() => { const { S, w, v, C, K, st, g } = X; const hace = {}; for (let k = 0; k < 90; k++) { S.simulate(20); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (j?.type === 'Upgrade' || j?.type === 'Build' || j?.type === 'Mine' || j?.type === 'Uproot') { const l = `${j.type}${j.kind ?? ''} ${j.phase}`; hace[l] = (hace[l] ?? 0) + 1; } } } const e = C.castleOf(w, v); return { hace, dia: +(S.clock.tick / 3600).toFixed(1), campamento: st.level ?? 0, obra: st.upgrade ?? null, castillo: e, plano: g.planList.filter(i => g.plan[i] === 21).map(i => g.planHave[i]), sinCamino: g.planList.filter(i => g.plan[i] === 21).map(i => (g.planFar?.get(i) ?? 0) > S.clock.tick), porDespejar: g.planList.filter(i => g.plan[i] === 21).map(i => { let n = 0; for (let y = -3; y <= 1; y++) for (let x = -3; x <= 3; x++) if (K.dirty(g, i + y * g.w + x)) n++; return n; }), obras: g.planList.filter(i => g.plan[i] > 3 && g.plan[i] !== 11).map(i => g.plan[i]).join(), casas: v.huts.map(h => w.get(h, 'Structure').hall ? 'C' : w.get(h, 'Structure').level).join(''), gente: [...w.query('Person')].length, piedra: w.get(v.storage, 'Inventory').items.stone ?? 0, madera: w.get(v.storage, 'Inventory').items.wood ?? 0, falta: v.none ?? v.noneOf ?? null, instalados: !!v.rooted, ganas: v.leader != null ? +C.castleWish(w, v, v.leader, { people: 20, k: v.polity?.k, tick: S.clock.tick }).toFixed(2) : null, comida: v.lowFood ?? 0, encimado: S.overlaps(), forma: v.polity?.k ?? null }; });
    console.log((Date.now() - t0) / 1000 | 0, 's', JSON.stringify(r));
  }
  console.log((await p.evaluate(() => { const { v, mira } = X; mira(v.center[0], v.center[1], 4); return v.log.map(l => `día ${l.day}: ${l.text}`); })).join('\n')); await foto(`solo-${semilla}`);
}
await nav.close(); srv.close(); console.log(malo.size ? 'Para mirar:\n' + [...malo].map(m => m.join('  ')).join('\n') : 'Todo bien'); process.exit(malo.size ? 1 : 0);
