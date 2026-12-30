// Prueba los títulos de los guerreros (src/world/renown.js): node herramientas/titulos.mjs dragon|oso|rey|fama [raza1] [raza2] [carpeta] [semilla]
// Cada parte va por separado (menos de un minuto; fama, dos días de juego, algo más): se pueden correr a la vez.
// Mundo sin animales y dos pueblos. Se arma la situación (un dragón ya malherido, un oso, una guerra); pelear, enterarse, contarlo, festejar y tener envidia sale de cada uno.
// PASOS=300 para seguirla más tiempo (cada paso son 25 ticks; el día tiene 3600).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, que = A[2] ?? 'dragon', ra = A[3] ?? 'persona', rb = A[4] ?? 'orc', rc = 'no', salida = A[5] ?? '/tmp/titulos', semilla = A[6] ?? '2026';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'es' }), malo = [];
p.on('pageerror', e => malo.push(e.stack ?? String(e))); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.click('[data-go=new]', { timeout: 60000 }); await p.fill('#mseed', semilla); await p.click('[data-val=empty]'); await p.click('[data-go=create]');
await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
const lugar = await p.evaluate(([ra, rb, rc]) => {
  const S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h; S.clock.speed = 0; let best = null, bs = -1;
  const lib = (x, y) => { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [2, 3, 4].includes(m.bio[(y + b) * W + x + a]) && !g.tree[(y + b) * W + x + a]) n++; return n; };
  for (let y = 12; y < H - 12; y += 3) for (let x = 12; x < W - 40; x += 3) { const n = Math.min(lib(x, y), lib(x + 24, y)); if (n > bs) { bs = n; best = [x, y]; } }
  const [x, y] = best, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  const lug = [[ra, x, y], [rb, x + 24, y]]; if (rc !== 'no') { let b2 = null, b2s = -1; for (let q = 12; q < H - 12; q += 3) for (let u = 12; u < W - 12; u += 3) { const d1 = Math.hypot(u - x, q - y), d = Math.hypot(u - x - 24, q - y); if (d < 22 || d > 45 || d1 < 26) continue; const n = lib(u, q) - d * 0.5; if (n > b2s) { b2s = n; b2 = [u, q]; } } lug.push([rc, ...b2]); }
  lug.forEach(([r, X, Y]) => { for (let i = 0; i < 8; i++) S.summon(X + i % 3, Y + (i / 3 | 0), r === 'persona' ? null : r); });
  const PLENTY = { human: { bread: 60, wood: 50, iron: 20, hide: 20 }, dwarf: { stone: 60, wood: 30, iron: 30, coal: 25, gold: 14, shroom: 60 }, elf: { walnut: 60, apple: 30, chamomile: 20, mint: 20 }, orc: { dmeat: 80, hide: 40, wood: 40, bones: 30, spear: 9 }, alien: { glow: 80 } };
  window.A = { w, poor: null, towns: () => [S.village, ...(S.village.rivals ?? [])], n: v => v.faction?.name ?? 'Valdoro', hungry: () => { for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.7); if (n.thirst != null) n.thirst = Math.max(n.thirst, 0.7); } },
    run(k) { for (let i = 0; i < k; i += 50) { A.hungry(); for (const v of A.towns()) { const I = w.get(v.storage, 'Inventory'); if (I && v !== A.poor) for (const [k, q] of Object.entries(PLENTY[v.race ?? 'human'])) I.items[k] = Math.max(I.items[k] ?? 0, q); } S.simulate(50); } },
    envoy: () => A.towns().flatMap(v => { const E = v.envoy, T = E && w.get(E.who, 'Brain')?.envoy; if (!T) return []; const q = w.get(E.who, 'Position'); return [{ e: E.who, what: T.what, phase: T.phase, yes: T.yes, x: q.x, y: q.y, talk: w.get(E.who, 'Brain').job?.talk ?? null, label: w.get(E.who, 'Brain').label, from: A.n(v) }]; }) };
  return best;
}, [ra, rb, rc]);
const foto = async (n, x, y, z = 6) => { await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await p.waitForTimeout(700); await p.screenshot({ path: path.join(salida, n + '.png') }); };
for (let i = 0; i < 80; i++) { await p.evaluate(() => A.run(50)); if (await p.evaluate(() => A.towns().every(v => { const k = A.w.get(v.storage, 'Structure').kind; return k !== 'stash' || !(v.race || k === 'stash') || (v.race && !A.w.get(v.storage, 'Structure').rise && A.w.get(v.storage, 'Structure').name !== 'Lugar de reunión'); }))) break; }
console.log('pueblos:', await p.evaluate(() => A.towns().map(v => `${A.n(v)} (${v.race ?? 'gente'}) ${A.w.get(v.storage, 'Structure').name}`).join(' · ')), await p.evaluate(() => `día ${__sb.clock.day} ${__sb.clock.hour.toFixed(1)}`));
await p.evaluate(async () => {
  const imp = m => import(new URL(m, document.baseURI).href), R = await imp('src/world/renown.js'), C = await imp('src/world/critters.js'), Sp = await imp('src/entities/spawn.js'), F = await imp('src/world/family.js'), M = await imp('src/world/military.js'), rng = (await imp('src/core/rng.js')).makeRng(7), S = __sb, w = A.w;
  const T = window.T = { R, M, w, name: e => F.nameOf(w, e), of: v => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && Sp.lifeStage(w, e) !== 'young'),
    at: e => w.get(e, 'Position'), arm: (v, n) => { const W = { orc: 'garrote', dwarf: 'martillo', elf: 'hojas', alien: 'rayo' }[v.race] ?? 'espada'; for (const e of T.of(v).slice(0, n)) if (!w.has(e, 'Soldier')) w.add(e, 'Soldier', { xp: 30, weapon: W, armor: 0, shield: 0, kills: 0 }); },
    beast: (id, x, y, hp) => { const e = Sp.spawnAnimal(S.world, rng, id, x, y, { sex: 'M', ageFrac: 0.5 }), h = w.get(e, 'Health'); h.hp = hp; w.get(e, 'Needs').hunger = 0.1; return e; },
    dragon: (x, y, hp) => { C.releaseHunter(S.grid, 'dragon', x, y, rng, S.world); S.simulate(1); const c = S.grid.critters.filter(o => o.k === 'dragon').at(-1); c._H.hp = hp; return c; },
    heroes: () => [...w.query('Person', 'Health')].filter(e => R.titlesOf(w, e).length).map(e => ({ e, n: T.name(e), v: A.n(A.towns().find(v => (v.id ?? 0) === (w.get(e, 'Home').village ?? 0))), t: R.titlesOf(w, e).map(k => R.titleName(w, e, k)), ...T.at(e), by: R.renownCard(w, e).by })),
    cheers: () => [...w.query('Person', 'Brain')].filter(e => w.get(e, 'Brain').job?.type === 'Cheer').map(e => ({ e, on: !!w.get(e, 'Brain').job.on, act: w.get(e, 'Brain').job.act, lead: w.get(e, 'Brain').job.lead, ...T.at(e), l: w.get(e, 'Brain').label })) };
});
const ver = async t => console.log(`\n${t}:`, JSON.stringify(await p.evaluate(() => T.heroes().map(({ n, v, t, by }) => ({ n, v, t, by })))));
// La situación: un dragón malherido, un oso, o una guerra en la que quien guía está débil. fama: el dragón, y después dos días para que corra la voz.
const [ax, ay] = await p.evaluate(() => { const v = A.towns()[0]; T.arm(v, 4); const C = __sb.clock, h = C.tick % 3600; C.tick += (h < 1300 ? 1300 : 4900) - h; const q = T.at(T.of(v)[0]); return [q.x, q.y]; });
let fiesta = 0;
const mirar = async (n, pre) => { for (let i = 0; i < n; i++) {
  await p.evaluate(() => A.run(25)); const L = await p.evaluate(() => T.cheers()), on = L.filter(q => q.on || q.lead);
  if (on.length >= 3 && L.some(q => q.act) && fiesta < 4) { fiesta++; console.log('  fiesta', await p.evaluate(() => __sb.clock.hour.toFixed(1)), JSON.stringify(L.map(q => q.l))); await foto(`${pre}-fiesta${fiesta}`, on.reduce((s, q) => s + q.x, 0) / on.length, on.reduce((s, q) => s + q.y, 0) / on.length, 10); }
} };
// Si en ese rato nadie lo mató, el último golpe se lo da uno que está cerca (lo que se prueba es lo que viene después).
const golpe = async k => console.log('  último golpe:', await p.evaluate(async k => {
  const x = T[k], c = typeof x === 'object', H = c ? x._H : A.w.get(x, 'Health'); if (c ? x.gone : !H || A.w.has(x, 'Carcass')) return 'lo mataron solos';
  const F = await import(new URL('src/world/felt.js', document.baseURI).href), t = A.towns(), e = T.of(k === 'jefe' ? t[1] : t[0])[1], q = c ? x : T.at(x); Object.assign(T.at(e), { x: q.x + 1, y: q.y }); F.felt(x, e, T.at(e), __sb.clock.tick); H.hp = 0; H.cause = 'guerra'; A.run(5); return T.name(e);
}, k));
if (que === 'dragon' || que === 'fama') { await p.evaluate(([x, y]) => { T.d = T.dragon(x + 2, y + 1, 0.03); }, [ax, ay]); await mirar(16, 'dragon'); await golpe('d'); await mirar(30, 'dragon'); console.log('dragón:', await p.evaluate(() => `${T.d.gone ? 'muerto' : 'vivo'} ${T.d._H.hp.toFixed(0)} ${T.d._H.cause} ${T.d.s}`)); }
if (que === 'oso') { await p.evaluate(([x, y]) => { T.o = T.beast('bear', Math.floor(x) + 2, Math.floor(y) + 1, 8); }, [ax, ay]); await mirar(16, 'oso'); await golpe('o'); await mirar(24, 'oso'); console.log('oso:', await p.evaluate(() => JSON.stringify([A.w.get(T.o, 'Health'), A.w.has(T.o, 'Carcass')]))); }
if (que === 'rey') {
  await p.evaluate(() => { const S = __sb, C = S.clock, [a, b] = A.towns(), id = v => v.id ?? 0, t = C.tick, set = (v, u) => Object.assign((v.relations ??= {})[id(u)] ??= { opinion: 0 }, { opinion: -0.7, met: t - 7200, state: 'war', since: t, began: 8 }); set(a, b); set(b, a); T.arm(b, 5); T.arm(a, 4);
    T.jefe = T.of(a)[0]; for (const e of T.of(a)) if (A.w.get(e, 'Leader')?.rank === 'king') T.jefe = e; if (a.race) { T.jefe = a.head ?? T.jefe; a.head = a.chief = T.jefe; } else if (A.w.has(T.jefe, 'Leader')) A.w.get(T.jefe, 'Leader').rank = 'king'; else A.w.add(T.jefe, 'Leader', { rank: 'king', since: 0 });
    T.of(b).filter(e => A.w.has(e, 'Soldier')).slice(0, 2).forEach((k, i) => { const q = T.at(T.jefe); Object.assign(T.at(k), { x: q.x + 1 + i, y: q.y }); }); });
  for (let i = 0; i < 16 && !(await p.evaluate(() => T.heroes().some(h => A.w.get(h.e, 'Person').renown.t.king))); i++) await p.evaluate(() => { const h = A.w.get(T.jefe, 'Health'); if (h) h.hp = Math.min(h.hp, 2); A.run(25); });
  await golpe('jefe'); await mirar(30, 'rey');
}
await ver(que); console.log(await p.evaluate(() => A.towns().map(v => `${A.n(v)}: ${JSON.stringify(v.relations)}\n   ` + (v.log ?? []).slice(-10).map(l => l.text).join('\n   ')).join('\n')));
if (que === 'fama') for (let i = 0; i < +(process.env.PASOS ?? 72); i++) { await p.evaluate(() => A.run(100)); if (i % 24 === 23) await ver(await p.evaluate(() => `día ${__sb.clock.day}`)); }
console.log('cuentas:', await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /fama|título|festeja|Hazaña|riña|brawl/i.test(k))))));
// 4. Cuánto cambia una pelea si sabe quién es el otro.
console.log('miedo:', await p.evaluate(() => { const H = T.heroes()[0]; if (!H) return 'sin héroes'; const L = [...A.w.query('Person', 'Brain', 'Health')].filter(e => e !== H.e); return L.map(e => T.R.dread(A.w, e, H.e).toFixed(2)).join(' '); }));
// 5. Guardar y abrir.
console.log('guardar y abrir:', await p.evaluate(() => { const q = () => JSON.stringify(T.heroes().map(h => [h.n, h.t, h.by])), a = q(); __sb.load(__sb.snapshot()); return q() === a ? 'igual' : `DISTINTO ${a} ${q()}`; }));
await p.waitForTimeout(500);
const h = await p.evaluate(() => T.heroes()[0]); if (h) { await foto(`${que}-heroe`, h.x, h.y, 7); await p.mouse.click(await p.evaluate(() => document.querySelector('.stage').getBoundingClientRect().left + document.querySelector('.stage').clientWidth / 2), await p.evaluate(() => document.querySelector('.stage').getBoundingClientRect().top + document.querySelector('.stage').clientHeight / 2) - 12); await p.waitForTimeout(500); await p.locator('text=Su fama').first().click({ timeout: 3000 }).catch(() => console.log('no encontré «Su fama» en la ficha')); await p.waitForTimeout(400); await p.locator('text=Su fama').first().scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: path.join(salida, `${que}-ficha.png`) }); }
await nav.close(); srv.close(); console.log(malo.length ? `MAL ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'Todo bien'); process.exit(malo.length ? 1 : 0);
