// Prueba una guerra entre razas: node herramientas/razas-guerra.mjs nace|guerra|paz raza1 raza2 [raza3 aliada de la 2, o no] [carpeta] [semilla]
// Mundo sin animales, para que tarde un par de minutos. Se arma solo la situación; declararla, juntarse, marchar, defenderse, ayudar y pedir la paz sale de cada uno.
// ARMADOS=1 empieza con cuatro guerreros por pueblo, dos con cada arma de su raza (data/race-arms.js), y saca una captura de cada arma peleando.
// SINFOTOS=1 no saca capturas ni dibuja, y TOPE=60 corta a los 60 segundos: para medir (cuántos presos, muertos, quién ganó).
// MIRA=1 dice contra quién se defienden cuando son varios, y en qué anda el enviado que todavía no salió.
// CUANTOS=14 personas por pueblo, en vez de 8.
// TORRES=1 empieza con una torre de vigía hecha en cada pueblo y cuenta quién sube, si avisa y cómo baja.
// PASOS=300 para seguirla más tiempo (cada paso son 25 ticks; el día tiene 3600).
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv, que = A[2] ?? 'nace', ra = A[3] ?? 'orc', rb = A[4] ?? 'dwarf', rc = A[5] ?? 'no', salida = A[6] ?? '/tmp/guerra', semilla = A[7] ?? '2026';
const { chromium } = createRequire(import.meta.url)('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer(async (q, r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); try { const d = await readFile(f); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(o => srv.listen(0, '127.0.0.1', o)); await mkdir(salida, { recursive: true });
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es' }), malo = [];
p.on('pageerror', e => malo.push(e.stack ?? String(e))); p.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url) && malo.push(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.click('[data-go=new]', { timeout: 60000 }); await p.fill('#mseed', semilla); await p.click('[data-val=empty]'); await p.click('[data-go=create]');
await p.waitForFunction(() => window.__sb?.playing, null, { timeout: 60000 });
const lugar = await p.evaluate(([ra, rb, rc, cuantos]) => {
  const S = __sb, g = S.grid, m = S.map, W = g.w, H = g.h; S.clock.speed = 0; let best = null, bs = -1;
  const lib = (x, y) => { let n = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (g.inside(x + a, y + b) && g.passable(x + a, y + b) && [2, 3, 4].includes(m.bio[(y + b) * W + x + a]) && !g.tree[(y + b) * W + x + a]) n++; return n; };
  for (let y = 12; y < H - 12; y += 3) for (let x = 12; x < W - 40; x += 3) { const n = Math.min(lib(x, y), lib(x + 24, y)); if (n > bs) { bs = n; best = [x, y]; } }
  const [x, y] = best, w = new Proxy({}, { get: (_, k) => (typeof S.world[k] === 'function' ? S.world[k].bind(S.world) : S.world[k]) });
  const lug = [[ra, x, y], [rb, x + 24, y]]; if (rc !== 'no') { let b2 = null, b2s = -1; for (let q = 12; q < H - 12; q += 3) for (let u = 12; u < W - 12; u += 3) { const d1 = Math.hypot(u - x, q - y), d = Math.hypot(u - x - 24, q - y); if (d < 22 || d > 45 || d1 < 26) continue; const n = lib(u, q) - d * 0.5; if (n > b2s) { b2s = n; b2 = [u, q]; } } lug.push([rc, ...b2]); }
  lug.forEach(([r, X, Y]) => { for (let i = 0; i < cuantos; i++) S.summon(X + i % 3, Y + (i / 3 | 0), r === 'persona' ? null : r); });
  const PLENTY = { human: { bread: 60, wood: 50, iron: 20, hide: 20 }, dwarf: { stone: 60, wood: 30, iron: 30, coal: 25, gold: 14, shroom: 60 }, elf: { walnut: 60, apple: 30, chamomile: 20, mint: 20 }, orc: { dmeat: 80, hide: 40, wood: 40, bones: 30, spear: 9 }, alien: { glow: 80 } };
  window.A = { w, poor: null, towns: () => [S.village, ...(S.village.rivals ?? [])], n: v => v.faction?.name ?? 'Valdoro', hungry: () => { for (const e of w.query('Person', 'Needs')) { const n = w.get(e, 'Needs'); n.hunger = Math.max(n.hunger, 0.7); if (n.thirst != null) n.thirst = Math.max(n.thirst, 0.7); } },
    run(k) { for (let i = 0; i < k; i += 50) { A.hungry(); for (const v of A.towns()) { const I = w.get(v.storage, 'Inventory'); if (I && v !== A.poor) for (const [k, q] of Object.entries(PLENTY[v.race ?? 'human'])) I.items[k] = Math.max(I.items[k] ?? 0, q); } S.simulate(50); } },
    envoy: () => A.towns().flatMap(v => { const E = v.envoy, T = E && w.get(E.who, 'Brain')?.envoy; if (!T) return []; const q = w.get(E.who, 'Position'); return [{ e: E.who, what: T.what, phase: T.phase, yes: T.yes, x: q.x, y: q.y, talk: w.get(E.who, 'Brain').job?.talk ?? null, label: w.get(E.who, 'Brain').label, from: A.n(v) }]; }) };
  return best;
}, [ra, rb, rc, +(process.env.CUANTOS ?? 8)]);
const foto = async (n, x, y, z = 6) => { if (process.env.SINFOTOS) return; await p.evaluate(([x, y, z]) => { const s = document.querySelector('.stage'), c = __sb.cam; c.z = z; c.x = s.clientWidth / 2 - x * 6 * z; c.y = s.clientHeight / 2 - y * 6 * z; }, [x, y, z]); await p.waitForTimeout(700); await p.screenshot({ path: path.join(salida, n + '.png') }); };
for (let i = 0; i < 80; i++) { await p.evaluate(() => A.run(50)); if (await p.evaluate(() => A.towns().every(v => { const k = A.w.get(v.storage, 'Structure').kind; return k !== 'stash' || !(v.race || k === 'stash') || (v.race && !A.w.get(v.storage, 'Structure').rise && A.w.get(v.storage, 'Structure').name !== 'Lugar de reunión'); }))) break; }
console.log('pueblos:', await p.evaluate(() => A.towns().map(v => `${A.n(v)} (${v.race ?? 'gente'}) ${A.w.get(v.storage, 'Structure').name}`).join(' · ')), await p.evaluate(() => `día ${__sb.clock.day} ${__sb.clock.hour.toFixed(1)}`));
// La situación. nace: se conocen, uno sacó cosas en la tierra del otro y se llevan mal; si hay guerra, la decide quien guía. guerra: ya empezó. paz: llevan tres días y ya se cobraron.
await p.evaluate(([que, rc, armados]) => {
  const S = __sb, C = __sb.clock, h = C.tick % 3600; const H = que === 'paz' ? 1330 : 1490; C.tick += (h < H ? H : 3600 + H) - h; const [a, b, c] = A.towns(), id = v => v.id ?? 0, t = C.tick;
  const set = (v, u, o) => Object.assign((v.relations ??= {})[id(u)] ??= { opinion: 0, state: 'neutral', since: 0 }, o);
  set(a, b, { opinion: -0.7, met: t - 7200, taken: { iron: 6, wood: 6 }, ...(que === 'guerra' && { state: 'war', since: t, began: 8 }) }); set(b, a, { opinion: -0.7, met: t - 7200, ...(que === 'guerra' && { state: 'war', since: t, began: 8 }) });
  if (c) { set(b, c, { opinion: 0.8, met: t - 7200, state: 'ally', since: t }); set(c, b, { opinion: 0.8, met: t - 7200, state: 'ally', since: t }); set(c, a, { opinion: 0, met: t }); set(a, c, { opinion: 0, met: t }); }
  if (armados) { const R = { orc: ['garrote', 'lanzaorca'], dwarf: ['martillo', 'ballesta'], elf: ['hojas', 'guja'], alien: ['rayo', 'rayo'], human: ['espada', 'lanza'] }; for (const v of A.towns()) [...A.w.query('Person', 'Health', 'Home')].filter(e => (A.w.get(e, 'Home').village ?? 0) === id(v)).slice(0, 4).forEach((e, i) => { const k = R[v.race ?? 'human'][i % 2]; S.world.add(e, 'Soldier', { xp: 40, weapon: k, kills: 0, since: t, ...(k === 'ballesta' && { bolts: 12 }) }); }); }
  if (que === 'paz') { set(a, b, { state: 'war', since: t - 3 * 3600, sated: t - 3000, began: 8, taken: {} }); set(b, a, { state: 'war', since: t - 3 * 3600, began: 8 }); }
  A.war = () => { const w = A.w, L = [...w.query('Person', 'Brain', 'Position', 'Home')].filter(e => w.get(e, 'Brain').march || w.get(e, 'Brain').envoy || ['Repel', 'Flash', 'Defend', 'Raid', 'Succor', 'Hide'].includes(w.get(e, 'Brain').job?.type));
    return L.map(e => { const b = w.get(e, 'Brain'), q = w.get(e, 'Position'), h = w.get(e, 'Health'); return { v: A.n(A.towns().find(v => id(v) === (w.get(e, 'Home').village ?? 0))), j: b.job?.type, what: b.march?.what ?? b.envoy?.what, ph: b.march?.phase ?? b.envoy?.phase, act: b.job?.act ?? null, arma: w.get(e, 'Soldier')?.weapon ?? null, lucha: b.job?.fought || b.job?.type === 'Defend', dazed: !!b.march?.dazed, hp: Math.round(h.hp / h.max * 100), y: q.y, x: q.x, label: b.label }; }); };
}, [que, rc, !!process.env.ARMADOS]);
if (process.env.TORRES) console.log('torres:', await p.evaluate(async () => {
  const S = __sb, g = S.grid, W = g.w, w = A.w, V = '?v=' + (await (await fetch('/index.html')).text()).match(/main\.js\?v=(\d+)/)[1], de = n => import(performance.getEntriesByType('resource').find(r => r.name.includes('/src/' + n))?.name ?? '/src/' + n + V);
  const B = await de('world/build.js'), R = await de('world/raise-works.js'), RW = await de('world/race-works.js'), { RACE_WORKS } = await de('data/race-works.js'), out = [];
  for (const v of A.towns()) { const [cx, cy] = v.center, q0 = v.race && RACE_WORKS.find(q => q.race === v.race && q.of === 'lookout'); let q = null, b = 1e9;
    const libre = (x, y) => { if (q0) return RW.raceFits(S.world, g, q0, x, y); for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) if (!g.passable(x + i, y + j) || g.built[(y + j) * W + x + i]) return false; return true; };
    for (let y = cy - 14; y < cy + 14; y++) for (let x = cx - 14; x < cx + 14; x++) { const d = Math.hypot(x - cx, y - cy); if (d > 4 && d < b && libre(x, y)) { b = d; q = [x, y]; } }
    if (!q) { out.push(A.n(v) + ' sin lugar'); continue; }
    if (q0) v.lookout = RW.raiseRace(w, g, v, q0, ...q, S.clock.tick) ?? v.lookout; else { B.placePlan(g, ...q, 17, v.id ?? 0); R.buildNow(w, g, v, q[1] * W + q[0], S.clock.tick); } v.threatUntil = S.clock.tick + 7200; out.push(`${A.n(v)} ${w.get(v.lookout, 'Structure')?.name}`); }
  A.torre = { sube: 0, avisa: 0, baja: 0, salta: 0, tics: [], por: {} }; const on = {}, sim = S.simulate.bind(S);
  S.simulate = n => { for (let i = 0; i < n; i++) { sim(1); for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job, up = j?.type === 'Lookout' && b.inside, o = on[e];
    if (up) { if (!o) { on[e] = { j, k: j.k, t: S.clock.tick }; A.torre.sube++; } else { if (j.cry && !o.c) { o.c = 1; A.torre.avisa++; A.torre.por[b.label] = (A.torre.por[b.label] ?? 0) + 1; } if (j.down && !o.d) { o.d = 1; A.torre.baja++; } o.k = j.k; } } else if (o) { if (o.k > 2) { A.torre.salta++; A.torre.por[`salta: ${b.label} (quedaban ${o.j.left}, salud ${Math.round(w.get(e, 'Health')?.hp ?? 0)}, ${JSON.stringify({ why: b.why, r: b.retreat, m: w.get(e, 'Mood')?.break, l: b.last })})`.slice(0, 400)] = 1; } A.torre.tics.push(S.clock.tick - o.t); delete on[e]; } } } };
  return out.join(' · ');
}));
if (process.env.SINFOTOS) await p.evaluate(() => { window.requestAnimationFrame = () => 0; });   // sin fotos no hace falta dibujar: rinde el doble
const fin = Date.now() + (process.env.TOPE ?? 1e6) * 1000;
p.on('console', m => process.env.VERLOG && new RegExp(process.env.VERLOG).test(m.text()) && console.log(m.text()));
const pasos = +(process.env.PASOS ?? 180), visto = new Set(), fotos = {}; let ultima = '';
for (let i = 0; i < pasos && Date.now() < fin; i++) {
  await p.evaluate(() => A.run(25)); const L = await p.evaluate(() => A.war()), hora = await p.evaluate(() => `${__sb.clock.day}d ${__sb.clock.hour.toFixed(1)}h`);
  const S = {}; for (const q of L) { const k = `${q.v} ${q.what ? `${q.what}/${q.ph}` : q.j}${q.act === 'fight' ? ' PELEA' : ''}${q.dazed ? ' encandilado' : ''}`; S[k] = (S[k] ?? 0) + 1; } const linea = Object.entries(S).map(([k, n]) => `${n} ${k}`).join(' · ');
  if (process.env.MIRA) { const D = await p.evaluate(() => { const w = A.w, out = [], T = {}; for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), j = b.job; if (['Defend', 'Repel'].includes(j?.type)) { const o = j.target ?? j.on ?? j.foe ?? j.e; if (o != null && w.has(o, 'Position')) { const k = o; (T[k] ??= []).push(j.type); } else (T.nada ??= []).push(j.type + ' ' + Object.keys(j)); }
      if (b.envoy?.phase === 'load') out.push(`ENVIADO ${j?.type} «${b.label}» ${JSON.stringify(b.envoy).slice(0, 260)} cd ${JSON.stringify(b.cooldown?.Envoy)} t ${__sb.clock.tick} en ${w.get(e, 'Position').x | 0},${w.get(e, 'Position').y | 0} pasos ${w.get(e, 'Mover').path.length} duerme ${!!b.asleep} ok ${j?.ok}`); }
    for (const [o, L] of Object.entries(T)) { if (L.length < 3) continue; if (o === 'nada') { out.push('sin blanco ' + L[0]); continue; } const e = +o, b = w.get(e, 'Brain'), q = w.get(e, 'Position'), sp = w.get(e, 'Species')?.id; out.push(`${L.length} (${L.filter(k => k === 'Defend').length} guardias) contra ${w.get(e, 'Person')?.name ?? sp} (${A.n(A.towns().find(v => (v.id ?? 0) === (w.get(e, 'Home')?.village ?? 0)) ?? {})}) ${b?.job?.type} «${b?.label}» march ${b?.march?.what ?? '-'}/${b?.march?.phase ?? '-'} captive ${!!b?.captive} en ${q.x | 0},${q.y | 0} centros ${A.towns().map(v => A.n(v) + ' ' + Math.hypot(v.center[0] - q.x, v.center[1] - q.y).toFixed(0)).join(' ')}`); } return out; }); for (const d of D) console.log('     >', d); }
  if (linea !== ultima && linea) { console.log(`  ${hora} ${linea} | salud ${L.map(q => q.hp).join(',')}`); ultima = linea; }
  for (const [k, z, f] of [['paz', 7, q => q.what === 'truce' && q.ph === 'talk'], ['junta', 6, q => q.ph === 'muster' && q.act], ['marcha', 5, q => q.ph === 'go' && q.what === 'raid' && !q.act], ['pelea', 7, q => q.act === 'fight'], ['destello', 7, q => q.j === 'Flash' || q.dazed], ['defiende', 7, q => q.j === 'Repel' && q.act], ['saqueo', 7, q => q.ph === 'loot' && q.act], ['ayuda', 6, q => q.what === 'help' && q.act === 'fight'], ['vuelve', 6, q => q.ph === 'back']]) { const q = L.find(f); if (q && (fotos[k] ??= 0) < 2) { await foto(`${k}${++fotos[k]}`, q.x, q.y, z); visto.add(k); } }
  if (process.env.ARMADOS) for (const q of L) if (q.arma && q.lucha && q.act) { const k = `arma-${q.arma}-${q.act}`; if ((fotos[k] ??= 0) < 3) { await foto(`${k}${++fotos[k]}`, q.x, q.y, 10); visto.add(k); } }
}
if (process.env.TORRES) { const T = await p.evaluate(() => A.torre); console.log('torre:', JSON.stringify(T)); if (T.salta) malo.push('alguien apareció abajo de la torre sin bajar'); }
console.log(await p.evaluate(() => A.towns().map(v => `${A.n(v)}: ${JSON.stringify(v.relations)} banda ${JSON.stringify(v.band ?? null)}\n   ` + (v.log ?? []).slice(-14).map(l => l.text).join('\n   ')).join('\n')));
p.on('console', m => /ANTES/.test(m.text()) && console.log(m.text()));
console.log('presos:', await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(__sb.grid.eth ?? {}).filter(([k]) => /preso|suelta|vencido|poste|rescatan|zafa/i.test(k))))));
const igual = await p.evaluate(() => { const q = () => JSON.stringify([A.towns().map(v => [v.relations, v.band ?? null]), A.war().filter(x => x.what).map(x => [x.v, x.what, x.ph])]), x = q(); __sb.load(__sb.snapshot()); const y = q(); if (x !== y) console.log("ANTES", x, "DESPUES", y); A.run(100); return x === y; }); if (!igual) malo.push('guardar y abrir cambió la guerra');
console.log('gente:', await p.evaluate(() => { const w = A.w, L = [...w.query('Person', 'Home')]; return A.towns().map(v => { const M = L.filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)); return `${A.n(v)} ${M.filter(e => !w.has(e, 'Carcass')).length} vivos, ${M.filter(e => w.has(e, 'Carcass')).length} muertos`; }).join(' · ') + ' · causas ' + JSON.stringify(__sb.stats?.deathsOf?.human ?? __sb.stats?.deaths ?? {}); }));
console.log('visto:', [...visto].join(', '));
await nav.close(); srv.close(); console.log(malo.length ? `MAL ${[...new Set(malo)].slice(0, 6).join('\n')}` : 'Todo bien'); process.exit(malo.length ? 1 : 0);
