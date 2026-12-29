// Deja vivir solos a varios pueblos grandes y anota lo que les pasa: guerras, paces, rebeliones, murallas, minas, ruinas y quién muere de qué.
//   node herramientas/medir-reinos.mjs REPO SEMILLA DIAS 20,16,16,12 salida.json [separación=40] [partida guardada para seguir] [antes.js: qué hacerle al empezar]
// Suelta grupos de esa cantidad de aldeanos, separados por esas casillas, y no toca nada más. Escribe salida.json después de cada día y una partida cada
// cuatro (salida.json.diaN), para mirarla o seguir desde ahí. «raro» junta lo que no debería pasar nunca (ver check, abajo).
import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const [RAIZ, semilla, dias, grupos, sal, sep = '40', desde, antes] = process.argv.slice(2);
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d))); });
await new Promise(o => srv.listen(0, '127.0.0.1', o));
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 900, height: 600 } }), errs = [];
pag.on('pageerror', e => errs.push(String(e.stack ?? e)));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, +semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`);
await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
if (desde) await pag.evaluate(s => __sb.load(s), fs.readFileSync(desde, 'utf8'));
const sitios = await pag.evaluate(([gs, sep, old]) => {
  const S = __sb; S.clock.speed = 0; window.requestAnimationFrame = () => 0;
  const out = [], g = S.grid, W = g.w, H = g.h;
  if (!old) {
    const c = [];
    for (let y = 8; y < H - 8; y += 2) for (let x = 8; x < W - 8; x += 2) { let n = 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [4, 5, 6].includes(S.map.bio[(y + b) * W + x + a])) n++; if (n > 120) c.push([n, x, y]); }
    c.sort((a, b) => b[0] - a[0]);
    for (const min of [sep, sep * 0.8, sep * 0.65]) for (const [, x, y] of c) { if (out.length >= gs.length) break; if (out.every(q => Math.hypot(q[0] - x, q[1] - y) >= min) && (!out.length || out.some(q => Math.hypot(q[0] - x, q[1] - y) < min * 2.2))) out.push([x, y]); }
    out.forEach(([x, y], k) => { for (let i = 0; i < gs[k]; i++) S.summon(x + i % 4, y + (i / 4 | 0)); });
  }
  const M = window.__m = { log: [], dead: [], odd: {}, seen: new WeakSet(), known: new Map(), mineAt: {}, born: 0 };
  const towns = () => (S.village ? [S.village, ...(S.village.rivals ?? [])] : []), day = () => +(S.clock.tick / 3600).toFixed(2);
  const odd = (k, text) => { const o = M.odd[k] ??= { n: 0, first: day(), last: 0, text }; o.n++; o.last = day(); o.text = text; };
  M.sample = () => {
    const w = S.world, now = new Set();
    for (const v of towns()) for (const n of v.log ?? []) if (!M.seen.has(n)) { M.seen.add(n); M.log.push([day(), v.id ?? 0, n.text]); }
    for (const e of w.query('Person', 'Health')) {
      now.add(e); const h = w.get(e, 'Health'), b = w.get(e, 'Brain');
      if (!M.known.has(e) && w.get(e, 'Family')?.mother != null && w.get(e, 'Age').ticks < 3600) M.born++;
      if (w.get(e, 'Needs').hunger < 0.35) {                             // el que pasa hambre: qué hace, qué hay en su almacén y qué lleva (herramientas/comercio/hambre.mjs lo lee)
        const v = towns().find(t => (t.id ?? 0) === (w.get(e, 'Home')?.village ?? 0)), have = it => Object.entries(it ?? {}).filter(([, n]) => n >= 1).map(([k, n]) => `${k} ${Math.round(n)}`).join(', '), p = w.get(e, 'Position'), q = v && w.has(v.storage, 'Position') ? w.get(v.storage, 'Position') : null;
        ((M.hungry ??= {})[e] ??= []).push([day(), w.get(e, 'Person').name, v?.id ?? 0, +w.get(e, 'Needs').hunger.toFixed(2), b?.job?.label ?? b?.label ?? '', have(v && w.get(v.storage, 'Inventory')?.items), have(w.get(e, 'Inventory')?.items), q ? Math.round(Math.hypot(p.x - q.x, p.y - q.y)) : -1, w.has(e, 'Sick') ? 1 : 0, w.get(e, 'Mood')?.break ? 1 : 0, b?.trade ? 1 : 0]);
      }
      M.known.set(e, { v: w.get(e, 'Home')?.village ?? 0, a: Math.round(w.get(e, 'Age').ticks / 3600), h: +w.get(e, 'Needs').hunger.toFixed(2), c: h.cause, j: b?.job?.type, s: w.has(e, 'Soldier') ? 1 : 0, n: w.get(e, 'Person').name });
    }
    for (const [e, o] of M.known) if (!now.has(e)) { M.known.delete(e); M.dead.push([day(), o.v, o.n, w.get(e, 'Carcass')?.cause ?? o.c, o.j, o.h, o.s, o.a]); }
  };
  M.check = (B, rock) => {
    const w = S.world, g = S.grid, W = g.w, all = towns(), ids = new Set(all.map(v => v.id ?? 0)), wall = k => k === B.PALISADE || k === B.WALL || k === B.GATE;
    const nm = v => v.faction?.name ?? "Valdoro";
    if (ids.size !== all.length) odd('pueblos con el mismo número', JSON.stringify(all.map(v => v.id)));
    const names = all.map(nm); if (new Set(names).size !== names.length) odd('dos pueblos con el mismo nombre', names.join(','));
    for (const v of all) {
      if (!ids.has(v.realm ?? v.id ?? 0)) odd('reino sin capital', nm(v));
      for (const [k, r] of Object.entries(v.relations ?? {})) {
        const o = all.find(t => (t.id ?? 0) === +k);
        if (!o) { if (r.state !== 'neutral') odd('trato con un pueblo que no existe', `${nm(v)} ${r.state} ${k}`); continue; }
        const q = o.relations?.[v.id ?? 0]; if ((q?.state ?? 'neutral') !== r.state) odd('uno cree que hay guerra y el otro no', `${nm(v)} ${r.state} / ${nm(o)} ${q?.state}`);
        if (r.state === 'war' && (v.realm ?? v.id) === (o.realm ?? o.id)) odd('guerra dentro de un reino', `${nm(v)} ${nm(o)}`);
        if (r.state === 'war' && S.clock.tick - r.since > 12 * 3600) odd('guerra de más de 12 días', `${nm(v)} ${nm(o)} op ${r.opinion.toFixed(2)}`);
      }
      if (v.raid && !ids.has(v.raid.target)) odd('ataque a un pueblo que no existe', nm(v));
      if (v.brokeFrom != null && !ids.has(v.brokeFrom)) odd('rebelde de un reino que no existe', nm(v));
      if (v.leader != null && !w.has(v.leader, 'Person')) odd('manda alguien que ya no está', nm(v));
    }
    const own = new Set(); for (const v of all) for (const i of [...(v.wallTiles ?? []), ...(v.gates ?? []), ...(v.oldWall ?? [])]) own.add(i);
    for (const p of g.pens ?? []) own.add(p.gate); for (const D of g.deserted ?? []) for (const i of D.tiles) own.add(i);
    const loose = []; for (let i = 0; i < g.built.length; i++) if (wall(g.built[i]) && !own.has(i) && ![1, -1, W, -W].some(d => g.built[i + d] === B.FENCE || g.plan[i + d] === B.FENCE)) loose.push(i);
    if (loose.length) odd('muralla suelta, de nadie', `${loose.length}: ${loose.slice(0, 5).map(i => `${i % W},${i / W | 0}`).join(' ')}`);
    const lone = g.planList.filter(i => !ids.has(g.planOwner[i] ?? 0)); if (lone.length) odd('plano de un pueblo que no existe', `${lone.length}`);
    for (const m of g.coalMines ?? []) {
      if (!ids.has(m.v) && !m.empty && !m.closed) odd('mina de un pueblo que no existe', m.name);
      if (m.prog < 1 && !m.closed && !m.empty && S.clock.tick - m.since > 6 * 3600) odd('mina a medio abrir más de 6 días', `${m.name} ${m.prog.toFixed(2)} madera ${m.wood}`);
    }
    for (const e of w.query('Structure', 'Position')) { const st = w.get(e, 'Structure'); if (st.kind !== 'ruin' && st.kind !== 'memorial' && st.village != null && st.village >= 0 && !ids.has(st.village)) odd('edificio de un pueblo que no existe', st.kind); }
    // cerrada: desde el centro, sin pasar por muralla, portón ni montaña (la muralla se apoya en la roca), no se tendría que poder salir
    for (const v of all) {
      const R = v.wallTiles; if (!v.walled || !R?.length) { v.walled || delete M.mineAt[v.id]; continue; }
      const miss = R.filter(i => !g.blocked[i] && !wall(g.built[i]) && g.built[i] !== B.FENCE && !g.farm[i] && !rock(g, i % W, i / W | 0));
      const noPlan = miss.filter(i => !g.plan[i]); if (noPlan.length) odd(`falta un tramo de muralla y nadie lo planeó: ${nm(v)}`, `${noPlan.length} de ${R.length}: ${noPlan.slice(0, 5).map(i => `${i % W},${i / W | 0}`).join(' ')}`);
      if (miss.length) continue;
      const [cx, cy] = v.center, seen = new Uint8Array(g.built.length), q = [cy * W + cx]; seen[q[0]] = 1; let out = 0;
      for (const i of q) { const x = i % W, y = i / W | 0; if (Math.hypot(x - cx, y - cy) > 60) { out = i; break; } for (const d of [1, -1, W, -W]) { const j = i + d; if (j < 0 || j >= seen.length || seen[j] || wall(g.built[j]) || !g.terrainPassable(j % W, j / W | 0) || rock(g, j % W, j / W | 0)) continue; seen[j] = 1; q.push(j); } }
      if (out) odd(`muralla terminada con un hueco: ${nm(v)}`, `sale por ${out % W},${out / W | 0}`);
    }
    const ov = S.overlaps(); if (ov.length ?? ov.n) odd('cosas encimadas', JSON.stringify(ov).slice(0, 300));
  };
  M.day = B => {
    const w = S.world, g = S.grid, W = g.w, out = [];
    for (const v of towns()) {
      const id = v.id ?? 0; let p = 0, k = 0, s = 0, hun = 0, sick = 0; for (const e of w.query('Person', 'Health')) { if ((w.get(e, 'Home')?.village ?? 0) !== id) continue; p++; if (w.get(e, 'Age').ticks < 20 * 3600) k++; if (w.has(e, 'Soldier')) s++; hun += w.get(e, 'Needs').hunger; if (w.has(e, 'Sick')) sick++; }
      const it = w.get(v.storage, 'Inventory')?.items ?? {}, R = v.wallTiles ?? [], n = k => R.filter(i => g.built[i] === k).length, kinds = {};
      for (const e of w.query('Structure')) { const st = w.get(e, 'Structure'); if ((st.village ?? 0) === id) kinds[st.kind] = (kinds[st.kind] ?? 0) + 1; }
      out.push({ id, name: v.faction?.name ?? "Valdoro", realm: v.realm ?? id, c: v.center, p, k, s, hun: +(hun / Math.max(1, p)).toFixed(2), kinds, it: { ...it }, wall: R.length ? { ring: R.length, pal: n(B.PALISADE), stone: n(B.WALL), gates: (v.gates ?? []).length, plan: R.filter(i => g.plan[i]).length } : null, loy: v.loyalty != null ? +v.loyalty.toFixed(2) : null, why: v.loyalWhy, app: v.approval, rel: Object.fromEntries(Object.entries(v.relations ?? {}).map(([a, r]) => [a, `${r.state[0]}${r.opinion.toFixed(2)}`])), need: v.need?.item, sacked: v.sacked });
    }
    let ruins = 0; for (const e of w.query('Structure')) if (w.get(e, 'Structure').kind === 'ruin') ruins++;
    return { day: day(), v: out, ruins, stubs: g.stubs?.length ?? 0, ghosts: g.ghosts?.length ?? 0, mines: (g.coalMines ?? []).map(m => `${m.v}:${m.name} ${m.prog.toFixed(1)} +${m.got}${m.closed ? ' cerrada' : ''}${m.empty ? ' vacía' : ''}`) };
  };
  return out;
}, [grupos.split(',').map(Number), +sep, !!desde]);
await pag.evaluate(async () => { const s = performance.getEntriesByType('resource').map(r => r.name).find(n => /\/world\/build\.js/.test(n)); window.__B = (await import(s)).BUILD; window.__rock = (await import(s.replace('build.js', 'ground.js').replace(/\?.*/, ''))).onRock; });
if (antes) console.log(JSON.stringify(await pag.evaluate(fs.readFileSync(antes, 'utf8'))));
console.log(semilla, 'sitios', JSON.stringify(sitios));
const D = [], t0 = Date.now();
for (let d = 0; d < +dias; d++) {
  await pag.evaluate(() => { for (let i = 0; i < 72; i++) { __sb.simulate(50); __m.sample(); if (i % 12 === 11) __m.check(__B, __rock); } });
  const r = await pag.evaluate(() => __m.day(__B)); D.push(r);
  console.log(`${semilla} d${r.day} ${(Date.now() - t0) / 1000 | 0}s`, r.v.map(v => `${v.name}[${v.realm}]:${v.p}(${v.k}n ${v.s}s) ham${v.hun}${v.wall ? ` muro ${v.wall.pal}+${v.wall.stone}/${v.wall.ring}` : ''}${v.loy != null ? ` leal${v.loy}` : ''} ${JSON.stringify(v.rel)}`).join(' | '), 'ruinas', r.ruins, 'minas', r.mines.join(';'));
  const fin = await pag.evaluate(() => ({ log: __m.log, muertos: __m.dead, nacidos: __m.born, raro: __m.odd, hambre: __m.hungry }));
  fs.writeFileSync(sal, JSON.stringify({ semilla, sitios, D, ...fin, errs }));
  if (d % 4 === 3) fs.writeFileSync(`${sal}.dia${Math.round(r.day)}`, await pag.evaluate(() => __sb.snapshot()));
}
await nav.close(); srv.close();
