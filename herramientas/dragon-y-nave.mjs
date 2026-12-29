// Prueba lo que hacen el dragón y la nave nodriza con los que levantan: node herramientas/dragon-y-nave.mjs [semilla] [carpeta de las capturas] [partes]
// Las partes (cow, sheep, human, garras, luz, rencor, juntos, dormido, dos) no dependen entre sí: se pueden correr a la vez, cada una en su proceso.
// 1. El dragón agarra una vaca, una oveja y una persona; se guarda y se abre mientras la aprieta y mientras vuela: tiene que seguir con la misma y comérsela.
// 2. La mano, con el ratón de verdad, le saca la presa de las garras y le saca a alguien de la luz a la nave: tienen que saltar los dos logros.
// 3. Guardar y abrir con el rencor contra un pueblo, echando fuego, y con la nave y el dragón a la vez.
// 4. El que se acerca al dragón dormido (primero ruge, después fuego), y dos dragones en la misma isla.
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(process.env.REPO ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), semilla = +(process.argv[2] ?? 2026), salida = process.argv[3] ?? '/tmp/dragon-y-nave';
const PARTES = (process.argv[4] ?? 'cow,sheep,human,garras,luz,rencor,juntos,dormido,dos').split(',');
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), pag = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), malo = [];
pag.on('pageerror', e => malo.push(e.stack ?? String(e))); pag.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await pag.addInitScript(seed => { window.claude = { hot: { data: { seed } } }; }, semilla);
await pag.goto(`http://127.0.0.1:${srv.address().port}/?jugar&sprites=2d`); await pag.waitForFunction(() => window.__sb?.playing, null, { timeout: 120000 });
const ver = (bien, que, dato = '') => { console.log(bien ? 'bien ' : 'MAL  ', que, dato); if (!bien) malo.push(`${que} ${dato}`); };
await pag.evaluate(async () => {
  const S = __sb, imp = p => import(new URL(p, location.href).href); S.clock.speed = 0;
  const { releaseHunter } = await imp('src/world/critters.js'), { spawnAnimal } = await imp('src/entities/spawn.js'), { makeRng } = await imp('src/core/rng.js'), rng = makeRng(7);
  const D = window.D = {
    all: () => S.grid.critters.filter(c => c.k === 'dragon' && !c.gone), one: () => D.all()[0],
    land() { const m = S.map; let b = null, bd = 1e9; for (let y = 5; y < m.H - 5; y++) for (let x = 5; x < m.W - 5; x++) { const d = Math.hypot(x - m.W / 2, y - m.H / 2); if (m.bio[y * m.W + x] === 5 && d < bd && S.grid.passable(x, y)) { bd = d; b = [x, y]; } } return b; },
    drop(x, y) { releaseHunter(S.grid, 'dragon', x, y, rng, S.world); return D.all().at(-1); },
    clear() { for (const c of D.all()) c.gone = true; S.simulate(2); },
    // una presa de esa especie en un lugar abierto a unas 14 casillas de la guarida, y el dragón en picada hacia ella
    hunt(o, id) {
      const g = S.grid, hx = o.home % g.w, hy = (o.home / g.w) | 0; let at = null;
      for (let k = 0; k < 4000 && !at; k++) { const a = rng() * 6.283, r = 12 + rng() * 6, x = Math.floor(hx + Math.cos(a) * r), y = Math.floor(hy + Math.sin(a) * r); if (g.inside(x, y) && g.passable(x, y) && !g.lakeWet?.[y * g.w + x] && !g.built[y * g.w + x]) at = [x, y]; }
      const e = id === 'human' ? S.summon(...at) : spawnAnimal(S.world, rng, id, at[0], at[1], { sex: 'F', ageFrac: 0.4 }), n = typeof e === 'number' ? e : [...S.world.query('Person')].at(-1);
      Object.assign(o, { x: at[0] - 4, y: at[1], z: 3, s: 'dive', t: 190, vf: 0.12, goal: 'hunt', prey: { e: n, id } }); return n;
    },
    until(ok, max = 3000) { for (let i = 0; i < max; i++) { if (ok()) return i; S.simulate(1); } return -1; },
    say(e) { const o = D.one(), w = S.world, M = w.get(e, 'Mover'), p = w.get(e, 'Position'); return { s: o?.s, hold: o?.hold, by: M?.aloft?.by ?? null, z: M?.aloft && +M.aloft.z.toFixed(2), d: p && +Math.hypot(p.x - o.x, p.y - o.y).toFixed(2), hp: w.get(e, 'Health')?.hp > 0, causa: w.get(e, 'Carcass')?.cause }; },
    reopen() { return S.load(S.snapshot()); },
  };
});
const [lx, ly] = await pag.evaluate(() => D.land());
const foto = async (n, x, y, z = 5) => { await pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await pag.waitForTimeout(1200); await pag.screenshot({ path: path.join(salida, n + '.png') }); };

// ---- 1. guardar con la presa ----
for (const id of ['cow', 'sheep', 'human'].filter(k => PARTES.includes(k))) for (const when of ['grip', 'haul']) {
  const r = await pag.evaluate(([id, when, x, y]) => {
    D.clear(); const o = D.drop(x, y), e = D.hunt(o, id);
    if (D.until(() => D.one()?.s === when, 400) < 0) return { no: D.say(e) };
    __sb.simulate(when === 'haul' ? 40 : 20); const a = D.say(e); const abre = D.reopen(), b = D.say(e); __sb.simulate(30); const c = D.say(e);
    return { e, abre, a, b, c };
  }, [id, when, lx, ly]);
  if (r.no) { ver(false, `${id}: no llegó a ${when}`, JSON.stringify(r.no)); continue; }
  if (id === 'cow' && when === 'haul') { const [x, y] = await pag.evaluate(() => [D.one().x, D.one().y - D.one().z / 2]); await foto('presa-al-abrir', x, y); }
  ver(r.abre && r.b.hold === r.e && r.c.hold === r.e && r.c.by === 'dragon' && r.c.d < 0.1, `${id}, guardado en ${when}: sigue con la presa`, JSON.stringify(r.c));
  const f = await pag.evaluate(e => { const n = D.until(() => D.one().hold == null, 1500); __sb.simulate(3); return { n, ...D.say(e) }; }, r.e);
  ver(f.causa === 'dragón', `${id}, guardado en ${when}: la llevó a la guarida`, JSON.stringify(f));
}
// ---- 2. la mano ----
const encuadra = (x, y, z) => pag.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam, b = s.getBoundingClientRect(); c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; return [b.left + s.clientWidth / 2, b.top + s.clientHeight / 2]; }, [x, y, z]);
const mano = async (x, y) => {
  if (!await pag.evaluate(() => document.querySelector('.stage').style.cursor.includes('grab'))) { if (!await pag.$('[data-t=hand]')) await pag.click('.dk[data-c=god]'); await pag.click('[data-t=hand]'); await pag.waitForTimeout(300); }   // tocar la pestaña ya abierta la cierra
  const [cx, cy] = await encuadra(x, y, 6); await pag.waitForTimeout(300); await pag.mouse.move(cx, cy); await pag.mouse.down(); await pag.waitForTimeout(400); await pag.mouse.move(cx + 40, cy + 10, { steps: 4 }); await pag.waitForTimeout(400);
};
const suelta = async () => { await pag.mouse.up(); await pag.waitForTimeout(200); };
const logro = id => pag.evaluate(async id => { const v = document.querySelector('script[src*="main.js"]').src.match(/\?v=\d+/)?.[0] ?? ''; const a = await import(`/src/core/achievements.js${v}`); return a.state.did[id] ?? 0; }, id);
if (PARTES.includes('garras')) {
  const r = await pag.evaluate(([x, y]) => { D.clear(); const o = D.drop(x, y), e = D.hunt(o, 'cow'); D.until(() => D.one()?.s === 'haul', 400); __sb.simulate(60); const p = __sb.world.get(e, 'Position'), A = __sb.world.get(e, 'Mover').aloft; return { e, x: p.x, y: p.y - A.z }; }, [lx, ly]);
  await mano(r.x, r.y); const h = await pag.evaluate(() => __sb.held && { e: __sb.held.o.e, k: __sb.held.o.c?.k, up: __sb.held.up }); await foto2('mano-garras');
  const d = await pag.evaluate(e => { __sb.simulate(3); return D.say(e); }, r.e); await suelta();
  const f = await pag.evaluate(e => { __sb.simulate(200); return D.say(e); }, r.e);
  ver(h?.e === r.e && d.by === 'mano' && f.hp && f.hold == null, 'la mano saca la presa de las garras', JSON.stringify({ h, d, f, logro: await logro('sueltapresa') }));
}
async function foto2(n) { await pag.screenshot({ path: path.join(salida, n + '.png') }); }
if (PARTES.includes('luz')) {
  const r = await pag.evaluate(([x, y]) => {
    D.clear(); for (let i = 0; i < 3; i++) __sb.summon(x + i * 3, y); __sb.ship(x, y); let C = null;
    D.until(() => (C = __sb.grid.nave?.crafts.find(c => c.s === 'lift' && c.t > 45)) || !__sb.grid.nave, 2500); if (!C) return null;
    const w = __sb.world, o = C.who, p = o.e != null ? w.get(o.e, 'Position') : o.c, A = o.e != null ? w.get(o.e, 'Mover').aloft : o.c.aloft; return { e: o.e ?? null, k: o.c?.k, x: p.x, y: p.y - A.z, z: A.z };
  }, [lx, ly]);
  if (!r) ver(false, 'la nave no subió a nadie'); else {
    await mano(r.x, r.y); const h = await pag.evaluate(() => __sb.held && { e: __sb.held.o.e, k: __sb.held.o.c?.k, up: __sb.held.up }); await foto2('mano-luz');
    await pag.evaluate(() => __sb.simulate(3)); await suelta(); const f = await pag.evaluate(e => { __sb.simulate(60); return e != null && { by: __sb.world.get(e, 'Mover')?.aloft?.by ?? null, hp: __sb.world.get(e, 'Health')?.hp }; }, r.e);
    ver(!!h?.up && (r.e == null || h.e === r.e), 'la mano saca a alguien de la luz', JSON.stringify({ r, h, f, logro: await logro('navemano') }));
  }
}
// ---- 3. rencor, fuego, y los dos a la vez ----
if (PARTES.includes('rencor')) {
  const r = await pag.evaluate(([x, y]) => {
    D.clear(); const o = D.drop(x, y); o.grudge = { v: 0, until: __sb.clock.tick + 9000, by: 'Ana' }; Object.assign(o, { flameAt: __sb.clock.tick, aim: { x: o.x + 2, y: o.y } });
    D.reopen(); __sb.simulate(5); const q = D.one(); return { g: q.grudge, aim: q.aim };
  }, [lx, ly]);
  ver(r.g?.v === 0 && r.aim, 'el rencor y la llamarada se guardan', JSON.stringify(r));
}
if (PARTES.includes('juntos')) {
  const s = await pag.evaluate(([x, y]) => {
    D.clear(); const o = D.drop(x, y), e = D.hunt(o, 'cow'), hx = o.home % __sb.grid.w, hy = (o.home / __sb.grid.w) | 0; __sb.ship(hx, hy); const L = []; let cargó = 0;
    for (let i = 0; i < 3500; i++) { __sb.simulate(1); const g = __sb.grid, N = g.nave, h = D.one()?.hold; if (h != null && N?.crafts.some(c => c.who?.e === h && ['lift', 'home', 'study', 'bring', 'lower'].includes(c.s))) L.push([i, h]); if (i % 700 === 350) { D.reopen(); cargó++; __sb.ship(hx, hy); if (D.one().hold == null) D.hunt(D.one(), 'sheep'); } }
    const w = __sb.world, colgados = [...w.query('Mover')].filter(e => { const A = w.get(e, 'Mover').aloft; return A && A.by === 'dragon' && D.one()?.hold !== e; }).length, eth = __sb.grid.eth;
    return { losDosALaVez: L.length, colgados, cargó, eth: Object.fromEntries(Object.entries(eth).filter(([k]) => /^dragon/.test(k))) };
  }, [lx, ly]);
  ver(!s.losDosALaVez && !s.colgados, 'dragón y nave juntos, guardando y abriendo', JSON.stringify(s));
}
// ---- 4. dormido, y dos juntos ----
if (PARTES.includes('dormido')) {
  const r = await pag.evaluate(([x, y]) => {
    D.clear(); const o = D.drop(x, y); D.until(() => ['lie', 'sleep'].includes(o.s) && !(o.z > 0), 2500); o.s = 'sleep'; o.t = 3000; o.vf = 1;
    const e = __sb.summon(Math.floor(o.x) + 1, Math.floor(o.y)), n = typeof e === 'number' ? e : [...__sb.world.query('Person')].at(-1), p = __sb.world.get(n, 'Position'), at = [o.x + 1.6, o.y]; let ruge = -1, fuego = -1;
    for (let i = 0; i < 900 && fuego < 0; i++) { if (!__sb.world.has(n, 'Position')) break; p.x = at[0]; p.y = at[1]; __sb.simulate(1); if (ruge < 0 && o.irked > 0) ruge = i; if (o.flameAt != null && __sb.clock.tick - o.flameAt < 5) fuego = i; }
    return { ruge, fuego, s: o.s };
  }, [lx, ly]);
  ver(r.ruge >= 0 && r.fuego > r.ruge, 'dormido: primero ruge y después echa fuego', JSON.stringify(r));
}
if (PARTES.includes('dos')) {
  const r = await pag.evaluate(([x, y]) => {
    D.clear(); D.drop(x, y); D.drop(x + 6, y + 4); const est = {}; let misma = 0, mal = 0;
    for (let i = 0; i < 3600; i++) { if (i % 900 === 0) for (const o of D.all()) if (o.hold == null && i % 1800 === 0) D.hunt(o, 'sheep'); __sb.simulate(1); const L = D.all(); for (const o of L) { est[o.s] = (est[o.s] ?? 0) + 1; if (!Number.isFinite(o.x + o.y + (o.z ?? 0))) mal++; } if (L[0]?.hold != null && L[0].hold === L[1]?.hold) misma++; }
    return { quedan: D.all().length, casas: new Set(D.all().map(o => o.home)).size, misma, mal, est, colores: new Set(D.all().map(o => o.tint)).size };
  }, [lx, ly]);
  ver(r.quedan === 2 && r.casas === 2 && !r.misma && !r.mal && r.est.haul > 0, 'dos dragones en la misma isla', JSON.stringify(r));
}
await nav.close(); srv.close();
if (malo.length) { console.error(`\n${malo.length} fallas:\n` + [...new Set(malo)].slice(0, 12).join('\n')); process.exit(1); }
console.log('\nSin errores.');
