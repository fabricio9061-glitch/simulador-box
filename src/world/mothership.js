// La nave nodriza y sus tres platillos (pestaña Divinidad, «Nave nodriza»). No viene nunca sola: la llama quien juega.
// Hace lo que cuentan las historias de ovnis: baja sin ruido, suelta platillos, alumbra a uno que anda solo, lo sube por la luz, lo estudia
// un rato y se lo queda. Es una invasión: cuando la nave se va, los que tiene adentro no vuelven nunca más (carryOff).
// Mientras sigue en el cielo todavía se los puede salvar: un rayo o una bomba a la madre los suelta, y si se cae, bajan sanos. Se la puede golpear y tirar abajo: ship-harm.js.
//
// Vive en grid.nave y no se guarda (al abrir la partida ya se fue, con los que tenía adentro: naveLog.aboard). Lo que sí se guarda es
// grid.naveLog: el carácter de la madre y de cada piloto, y a quiénes ya conocen. Son siempre los mismos cuatro, así que la próxima
// vez vuelven con otra curiosidad. El que se cae se queda a vivir acá (ship-crew.js), y en su lugar viene otro.
//   nave  { born, until, focus, crafts, aboard, know, crew }     know: quién la vio y qué hizo (mothership-mind.js)
//   craft { kind: 'madre' | 'plato', n, m, x, y, z, s, t, who, tx, ty, beam }
//   s     come (llega) · dock (adentro de la madre) · seek (busca o sigue a uno) · scan (lo alumbra) · lift (lo sube) · home (vuelve con él)
//         · study (lo mira por dentro) · leave (se va) · fall (se cae)
// El que sube está «aloft» con by: 'nave' (powers.js). Adentro lleva in: true: no se lo ve ni se lo toca, no pasa hambre, y su lugar
// en el mapa sigue siendo aquel de donde se lo llevaron. aboard: los que ya estudiaron, en la bodega: { who, keep, from }. crew: los que están por saltar de una nave que se cae.
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { nameOf } from './family.js';
import { isAlien } from '../data/races.js?v=877';
import { alive, grabbable, holder, massOf, placeOf, rise } from './powers.js?v=877';
import { shipMinds, taken } from './mothership-mind.js?v=877';
import { burst } from '../core/fx.js';
import { BOLT, HULL, catchBombs, falling, free, harm, left, mend, repaired } from './ship-harm.js?v=877';

export const HIGH = 6.5, LOW = 3.2;                                     // a qué altura vuelan la madre y los platillos (casillas)
const GONE = 'nave nodriza', STAY = 1700, STUDY = 230;                                         // cuánto se queda y cuánto estudia a cada uno, en ticks
const IGNORE = new Set(['camazotz', 'kraken', 'dragon', 'pfish', 'tadpole', 'krill', 'coral', 'urchin', 'clam', 'whale', 'orca', 'shark', 'axolotl', 'octopus', 'fish', 'ring', 'stranded', 'duck', 'swallow', 'bat', 'eagle', 'vulture', 'heron', 'parrot', 'toucan', 'owl', 'mole']);   // viven en el agua, bajo tierra o volando: el rayo no los puede subir
const LIKES = { human: 1, cow: 0.95, sheep: 0.8, goat: 0.7, pig: 0.7, dog: 0.6, cat: 0.6, elephant: 0.65, gorilla: 0.7, monkey: 0.6, lion: 0.55, tortoise: 0.55 };
const WILD = new Set(['lion', 'wolf', 'bear', 'jaguar', 'polar', 'caiman']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const keyOf = o => o.e ?? o.c?.e ?? o.c;
export const kindOf = (w, o) => (o.e != null ? w.get(o.e, 'Species').id : o.c.k);
const hull = c => (c.kind === 'madre' ? [5.4, 1.9] : [1.35, 0.6]);

// La memoria de la tripulación.
const logOf = (grid, rng) => grid.naveLog ??= { visits: 0, people: 0, beasts: 0, seen: {}, minds: [0, 1, 2, 3].map(() => ({ bold: rng(), curious: 0.35 + rng() * 0.65, careful: rng() })) };

// La llaman. Si ya está, va para donde se tocó: 'called'. Si se está yendo: 'going'.
export function callShip(grid, x, y, tick, rng = Math.random) {
  x = clamp(x, 6, grid.w - 6); y = clamp(y, 4, grid.h - 4);
  const N = grid.nave;
  if (N) {
    if (N.leaving) return 'going';
    N.focus = { x, y }; N.until = Math.max(N.until, tick + 700);
    const M = N.crafts.find(c => c.kind === 'madre'); if (M.s === 'seek' || M.s === 'scan') { M.who = null; M.s = 'seek'; M.t = 0; M.tx = x; M.ty = y; M.wait = tick + 90; }
    for (const c of N.crafts) if (c.s === 'seek') { c.who = null; c.wait = Math.min(c.wait ?? 0, tick + 20); }
    return 'called';
  }
  const L = logOf(grid, rng); L.visits++;
  const make = (kind, n) => ({ kind, n, m: L.minds[n], x, y, z: 24, lx: x, ly: y, lz: 24, s: kind === 'madre' ? 'come' : 'dock', t: 0, who: null, tx: x, ty: y, beam: 0, wait: tick + (n ? 170 + n * 45 : 260) });
  L.minds.forEach((m, n) => repaired(m, n ? 'plato' : 'madre', tick));
  grid.nave = { born: tick, until: tick + STAY + Math.floor(rng() * 500), focus: { x, y }, crafts: [make('madre', 0), make('plato', 1), make('plato', 2), make('plato', 3)], aboard: [], know: new Map(), took: { people: 0, beasts: 0 }, lost: 0, crew: [], leaving: false };
  return 'come';
}

// ---- a quién elegir ----
// Las crías, las madres recién paridas o de parto, los que tienen a alguien a cuestas y los que no están a la vista, no.
function fits(w, grid, o, small) {
  const q = grabbable(w, grid, o); if (!q) return false;
  if (o.e != null) {
    const b = w.get(o.e, 'Brain'), m = w.get(o.e, 'Mover');
    if (!b || b.mad?.z || m.aloft || m.swim || m.washed || lifeStage(w, o.e) === 'young' || w.has(o.e, 'Carcass') || b.canoe != null || b.over || b.job?.aboard || w.get(o.e, 'Pregnancy')?.lab || ['Labor', 'Nurse', 'BearNurse', 'Rescue', 'FishBoat', 'WhaleHunt', 'Umiak', 'Raid'].includes(b.job?.type)) return false;
    for (const k of w.query('Brain', 'Family')) if (w.get(k, 'Family').mother === o.e && w.get(k, 'Brain').job?.type === 'RideMother') return false;
  } else {
    const c = o.c; if (q.c !== c || IGNORE.has(c.k) || c.mad?.z || c.aloft || c.swim || c.young || c.egg || c.nb || c.lab || c.eggs || c.inNest || (c.z ?? 0) > 0.6 || ['hib', 'hole', 'under', 'carried', 'nest', 'den', 'brood', 'egg'].includes(c.s)) return false;
    for (const k of grid.critters) if (k.mom === c && k.young && !k.gone && dist(k, c) < 0.6) return false;
  }
  return !small || massOf(w, o) <= 1.2;
}
function choose(w, grid, C, rng) {
  const N = grid.nave, L = grid.naveLog, all = [], busy = new Set(N.crafts.filter(c => c.who).map(c => keyOf(c.who)));
  for (const e of w.query('Mover', 'Position', 'Health', 'Species')) if (!isAlien(w, e)) all.push({ e });   // a los suyos no los estudian
  for (const c of grid.critters ?? []) if (!c.gone && !c.away && !IGNORE.has(c.k)) all.push({ c });
  let best = null, bs = -Infinity;
  const people = [...w.query('Person', 'Position')].map(e => w.get(e, 'Position'));
  for (const o of all) {
    const p = placeOf(w, o), d = Math.hypot(p.x - N.focus.x, p.y - N.focus.y) * 0.6 + dist(p, C) * 0.4; if (d > 34) continue;
    const id = kindOf(w, o), k = keyOf(o); if (busy.has(k) || N.know.get(k)?.done) continue;
    const seen = L.seen[id] ?? 0, near = people.reduce((n, q) => n + (q !== p && dist(q, p) < 5 ? 1 : 0), 0);
    // le tira lo que más le interesa y lo que menos conoce; el cuidadoso esquiva testigos, y el miedoso, a las fieras
    const s = (LIKES[id] ?? 0.45) * (0.7 + 0.6 / (1 + seen * 0.35 * C.m.curious)) - d * 0.03 - Math.min(4, near) * 0.12 * C.m.careful - (WILD.has(id) ? 0.35 * (1 - C.m.bold) : 0) + rng() * 0.25;
    if (s > bs && fits(w, grid, o, C.kind === 'plato')) { bs = s; best = o; }
  }
  return best;
}

// ---- volar ----
const fly = (C, x, y, v) => { const dx = x - C.x, dy = y - C.y, d = Math.hypot(dx, dy), k = Math.min(1, v / (d || 1)), ease = Math.min(1, 0.25 + d / 3); C.x += dx * k * ease; C.y += dy * k * ease; return d; };
export const go = (C, s, t = 0) => { C.s = s; C.t = t; };
// Los que todavía tiene agarrados: no se murió, y no se lo sacaron de la luz.
const holds = (w, C) => !!C.who && alive(w, C.who) && holder(w, C.who).aloft?.by === 'nave';

// Un paso. Va justo antes de airTick, con todos los que están en el aire. Devuelve { news, done } si pasó algo que contar.
export function shipTick(w, grid, rng, tick) {
  const N = grid.nave; if (!N) return null;
  const L = grid.naveLog, M = N.crafts.find(c => c.kind === 'madre'), small = N.crafts.filter(c => c !== M), res = { news: [] };
  if (!N.told) { N.told = true; res.news.push('Una nave nodriza bajó del cielo'); }
  catchBombs(w, grid, rng, tick);
  shipMinds(w, grid, tick);
  const late = tick > N.until || N.lost;
  N.aboard = N.aboard.filter(q => holds(w, q)); if (tick % 10 === 0) for (const q of N.aboard) asWas(w, q);
  for (const C of [...N.crafts]) {
    C.lx = C.x; C.ly = C.y; C.lz = C.z; C.t++;
    if (C.s === 'fall') { if (falling(grid, C, rng, tick)) N.crafts.splice(N.crafts.indexOf(C), 1); continue; }
    mend(C, rng);
    step(w, grid, rng, tick, C, M, N, L, late, res);
    const lit = C.s === 'scan' ? 0.45 : C.s === 'lift' ? 1 : 0;
    C.beam += clamp(lit - C.beam, -0.08, 0.06);
  }
  if (late && !N.leaving && M?.s === 'seek' && small.every(c => c.s === 'dock' && !c.who)) { N.leaving = true; go(M, 'leave'); }
  if (M?.s === 'leave' && M.t > 110) N.crafts = [];                       // los de adentro se van con ella
  else N.crafts = N.crafts.filter(c => c.s !== 'leave' || c === M || c.t <= 110);
  for (const d of N.downs ?? []) { (res.downs ??= []).push(d); if (!d.inside) res.news.push(d.by != null && w.has(d.by, 'Person') ? (d.kind === 'madre' ? `Cayó la nave nodriza: el último flechazo fue de ${nameOf(w, d.by)}` : `${nameOf(w, d.by)} volteó un platillo a flechazos`) : d.kind === 'madre' ? 'Cayó la nave nodriza' : 'Cayó un platillo de la nave nodriza'); }
  N.downs = null;
  if (N.crew?.length) { const now = N.crew.filter(o => o.at <= tick); if (now.length) { res.crew = now; N.crew = N.crew.filter(o => o.at > tick); res.more = N.crew.length; } }
  if (!N.crafts.length && !N.crew?.length) {
    grid.nave = null;
    const { people: a, beasts: b } = N.fell ? { people: 0, beasts: 0 } : carryOff(w, grid, N.aboard.map(q => q.who)), P = a === 1 ? 'una persona' : `${a} personas`, B = b === 1 ? 'un animal' : `${b} animales`;
    if (!N.fell) res.news.push(N.lost ? 'La nave nodriza se fue, golpeada y echando humo' + (a || b ? `, con ${a && b ? `${P} y ${B}` : a ? P : B} adentro` : '') : a || b ? `La nave nodriza se fue y se llevó para siempre a ${a && b ? `${P} y ${B}` : a ? P : B}` : 'La nave nodriza se fue sin llevarse a nadie');
    res.done = { people: a, beasts: b };
  } else L.aboard = [...N.aboard, ...N.crafts].filter(q => q.who && holds(w, q) && holder(w, q.who).aloft.in).map(q => q.who.e ?? q.who.c.e);   // si se guarda ahora, al abrir ya se los llevó
  if (tick % 40 === 0 && M && M.s !== 'come' && M.s !== 'leave') flatten(grid, M, tick);
  return res;
}
function step(w, grid, rng, tick, C, M, N, L, late, res) {
  const big = C === M, high = (big ? HIGH : LOW) + ((C.dodge ?? 0) > tick ? (big ? 0.8 : 1.6) : 0), who = C.who, p = who && alive(w, who) ? placeOf(w, who) : null;
  switch (C.s) {
    case 'come': { const k = Math.min(1, C.t / 120); C.z = HIGH + (24 - HIGH) * (1 - k) ** 3; if (k >= 1) go(C, 'seek'); return; }
    case 'dock':                                                         // guardado en la panza de la madre: o estudia al que trajo, o espera para salir
      C.x = M.x; C.y = M.y; C.z = M.z;
      if (who && !holds(w, C)) { C.who = C.keep = null; return; }
      if (who && C.t % 10 === 0) asWas(w, C);
      if (who && C.t > STUDY * (0.8 + 0.5 * C.m.curious)) { stow(N, C, tick); return; }
      if (!who && !late && !C.scared && M.s !== 'come' && tick > C.wait) { C.x += (C.n - 2) * 1.4; go(C, 'seek'); C.tx = C.x; C.ty = C.y; }
      return;
    case 'seek': {
      C.z += (high + Math.sin(tick / 23 + C.n * 2) * 0.12 - C.z) * 0.06;
      if ((late || C.scared) && !who) { if (big) return; if (fly(C, M.x, M.y, 0.26) < 0.5) go(C, 'dock'); else C.z += (M.z - C.z) * 0.05 * (dist(C, M) < 3 ? 1 : 0); return; }
      if (!who) {
        if (tick > (C.wait ?? 0) && (tick + C.n * 7) % 25 === 0) { C.who = choose(w, grid, C, rng); C.t = 0; if (C.who) return; }
        if (fly(C, C.tx, C.ty, (big ? 0.05 : 0.1) * ((C.dodge ?? 0) > tick ? 1.7 : 1)) < 0.6 && rng() < ((C.dodge ?? 0) > tick ? 0.2 : 0.03)) { const a = rng() * 6.283, r = (big ? 4 : 8) * rng(); C.tx = clamp(N.focus.x + Math.cos(a) * r, 6, grid.w - 6); C.ty = clamp(N.focus.y + Math.sin(a) * r, 4, grid.h - 4); }   // da vueltas, mirando
        return;
      }
      if (!p || C.t > 420 || (C.t % 10 === 0 && !fits(w, grid, who, !big))) { C.who = null; C.wait = tick + 40; return; }   // se metió en su casa o en el agua: que se quede tranquilo
      if (fly(C, p.x, p.y, big ? 0.1 : 0.2) < 0.5) go(C, 'scan');
      return;
    }
    case 'scan':
      if (!p || !fits(w, grid, who, !big)) { C.who = null; C.wait = tick + 40; go(C, 'seek'); return; }
      fly(C, p.x, p.y, 0.16);
      if (dist(C, p) > 1.6) { go(C, 'seek', 200); return; }                // corre: lo sigue un rato y, si no puede, lo deja
      if (C.t > 26) {
        rise(w, grid, who, { by: 'nave', in: false, ang: 0, soft: true });
        N.know.set(keyOf(who), { st: 'up', at: tick, done: true }); C.keep = lifeOf(w, who); taken(w, grid, who, C, tick);
        go(C, 'lift');
      }
      return;
    case 'lift': {
      if (!holds(w, C)) { lost(C, tick); return; }
      const A = holder(w, who).aloft; A.z += 0.012 + Math.min(0.05, C.t * 0.0009); A.ang += 0.035; fly(C, p.x, p.y, 0.05);
      if (A.z < C.z - 0.35) return;
      inside(w, who, true); const id = kindOf(w, who), man = id === 'human'; L.seen[id] = (L.seen[id] ?? 0) + 1; N.took[man ? 'people' : 'beasts']++;
      if (man) res.news.push(`Una luz se llevó a ${nameOf(w, who.e)} por el aire`); else if (N.took.beasts === 1 && SPECIES[id]) res.news.push(`Una luz se llevó por el aire a ${ONE(w, who, id)}`);
      (res.took ??= []).push(id); C.from = { x: p.x, y: p.y }; go(C, big ? 'study' : 'home');
      return;
    }
    case 'home':
      if (!holds(w, C)) { lost(C, tick); return; }
      asWas(w, C); if (fly(C, M.x, M.y, 0.24) < 0.5) go(C, 'dock'); else if (dist(C, M) < 3) C.z += (M.z - C.z) * 0.08;
      return;
    case 'study':
      if (!holds(w, C)) { lost(C, tick); return; }
      asWas(w, C); C.z += (high + Math.sin(tick / 23) * 0.12 - C.z) * 0.06; if (C.t > STUDY * (0.8 + 0.5 * C.m.curious)) { stow(N, C, tick); go(C, 'seek'); }
      return;
    case 'leave': C.z += 0.004 + (C.t / 110) ** 2 * 0.7; C.beam = 0;
  }
}
const ONE = (w, o, id) => { const f = w.get(o.e, 'Sex')?.sex === 'F'; return { cow: f ? 'una vaca' : 'un toro', sheep: f ? 'una oveja' : 'un carnero', pig: f ? 'una cerda' : 'un cerdo', dog: f ? 'una perra' : 'un perro', cat: f ? 'una gata' : 'un gato' }[id] ?? 'un animal'; };

// ---- el que está adentro ----
// No le corre el hambre, ni la sed, ni la edad: para él fue un instante. C.keep es cómo estaba al subir.
function lifeOf(w, o) {
  if (o.e == null) { const c = o.c; return { vf: c.vf, vw: c.vw, ve: c.ve, vh: c.vh }; }
  return { hp: w.get(o.e, 'Health').hp, needs: { ...w.get(o.e, 'Needs') } };
}
function asWas(w, C) { const o = C.who, k = C.keep; if (!k) return; if (o.e == null) Object.assign(o.c, k); else { w.get(o.e, 'Health').hp = k.hp; Object.assign(w.get(o.e, 'Needs') ?? {}, k.needs); } }
function inside(w, o, yes) {
  const A = holder(w, o).aloft; A.in = yes;
  if (o.e != null) w.get(o.e, 'Brain').inDen = yes; else o.c.away = yes ? true : undefined;
}
// Ya lo estudiaron: queda en la bodega de la madre, y la nave que lo trajo sale a buscar a otro.
function stow(N, C, tick) { N.aboard.push({ kind: 'preso', who: C.who, keep: C.keep, from: C.from, s: 'held', z: C.z }); C.who = C.keep = C.from = null; C.wait = tick + 70; }
function lost(C, tick) { C.who = C.keep = null; C.wait = tick + 160; go(C, 'seek'); }
// Suelta al que tiene: baja despacio, con lo que le queda de luz. true si tenía a alguien en el aire.
export function letDown(w, C) {
  const o = C.who; if (!o || !alive(w, o)) { C.who = null; return false; }
  const A = holder(w, o).aloft; let had = false;
  if (A?.by === 'nave') {
    if (A.in) { inside(w, o, false); A.z = A.lz = Math.max(1, C.z - 0.35); }
    asWas(w, C); A.by = null; A.vx = A.vy = A.vz = 0; A.soft = true; had = true;
  }
  C.who = C.keep = null; return had;
}

// ---- los que se lleva ----
// La nave se fue con ellos: dejan este mundo, sin cuerpo ni tumba (causa «nave nodriza»: systems/death.js). Los suyos no lo ven: esperan un día, y
// cuando no vuelve empieza el duelo (farewell.js). Va antes de deathSystem, en el mismo paso.
function carryOff(w, grid, list) {
  const n = { people: 0, beasts: 0 }, L = grid.naveLog;
  for (const o of list) {
    if (!alive(w, o)) continue;
    n[o.e != null && w.has(o.e, 'Person') ? 'people' : 'beasts']++;
    if (o.e != null) { if (w.has(o.e, 'Leader')) L.chief = o.e; const H = w.get(o.e, 'Health'); H.hp = 0; H.cause = GONE; } else { if (o.c._H) { o.c._H.hp = 0; o.c._H.cause = GONE; } o.c.gone = true; }
  }
  L.people += n.people; L.beasts += n.beasts; L.aboard = null; return n;
}
// Se guardó la partida con la nave en el cielo: al abrirla ya no está, y los que tenía adentro tampoco.
export function shipGone(w, grid) {
  const ids = grid.naveLog?.aboard; if (grid.nave || !ids?.length) return;
  carryOff(w, grid, ids.map(e => { const c = (grid.critters ?? []).find(q => q.e === e && !q.gone); return c ? { c } : { e }; }));
}

// ---- lo que le puede hacer quien juega ----
// La nave que se ve en ese punto del mapa (está dibujada más arriba que su lugar en el suelo).
export function shipAt(grid, x, y) {
  for (const C of [...grid.nave?.crafts ?? []].reverse()) {
    if (C.s === 'dock') continue;
    const [a, b] = hull(C), dx = (x - C.x) / a, dy = (y - (C.y - C.z)) / b; if (dx * dx + dy * dy < 1) return C;
  }
  return null;
}
// Le dio un rayo: suelta a los que tiene, y le lastima el casco (ship-harm.js). Si le da a la madre, sueltan todos. Devuelve cuántos soltaron.
export function shipHit(w, grid, C, tick) {
  const N = grid.nave, all = C.kind === 'madre' ? N.crafts : [C]; let freed = 0;
  for (const c of all) { if (c.s === 'fall') continue; freed += free(w, grid, c, tick); if (c.s !== 'dock' && c.s !== 'leave' && c.s !== 'come') go(c, 'seek'); c.wait = tick + 400; c.shake = tick + 30; }
  C.x += 0.3; for (let k = 0; k < 4; k++) burst(C.x + (k - 1.5) * hull(C)[0] * 0.4, C.y - C.z, k % 2 ? 'spark' : 'smoke');
  harm(w, grid, C, BOLT * (0.85 + Math.random() * 0.3), tick);
  return freed;
}

// El pasto de abajo queda acostado en círculos, como en los trigales de las fotos. Se vuelve a parar solo: grid.laid guarda el centro de cada marca y la dibuja render/grass.js.
export const LAID = 2 * 3600;                                            // lo que tarda en pararse del todo (pasos)
function flatten(grid, M, tick) {
  if (Math.hypot(M.x - (M.gx ?? -99), M.y - (M.gy ?? -99)) > 1) { M.gx = M.x; M.gy = M.y; M.gt = tick; return; }
  if (tick - M.gt < 120 || M.pressed === M.gt) return;
  M.pressed = M.gt;
  const x = Math.floor(M.gx) + 0.5, y = Math.floor(M.gy) + 0.5, L = (grid.laid ?? []).filter(o => tick - o.at < LAID && Math.hypot(o.x - x, o.y - y) > 7.3);   // si cae encima de otra marca, queda la nueva
  L.push({ x, y, at: tick }); grid.laid = L;
}

// ---- la ficha ----
const DOES = { come: 'Está bajando', dock: 'Guardado en la nave nodriza', seek: 'Busca a alguien', scan: 'Lo alumbra', lift: 'Lo sube por la luz', home: 'Lo lleva a la nave nodriza', study: 'Lo estudia', leave: 'Se va', fall: '¡Se cae!' };
export function shipInfo(w, grid, C) {
  const N = grid.nave; if (!N?.crafts.includes(C)) return null;
  const big = C.kind === 'madre', L = grid.naveLog, aboard = N.crafts.filter(c => c.who && alive(w, c.who) && holder(w, c.who).aloft?.in && (big ? c === C || c.s === 'dock' : c === C)).map(c => c.who).concat(big ? N.aboard.map(q => q.who) : []);
  const id = C.who && alive(w, C.who) ? kindOf(w, C.who) : null, m = C.m, n = id ? (L.seen[id] ?? 0) : 0;
  const angry = (C.angry ?? 0) > (grid.tickNow ?? 0) && C.who;
  const say = C.s === 'fall' ? (m.careful > 0.45 ? '¡No llego! ¡Que no haya nadie abajo!' : '¡Nos caemos! ¡Agárrense!') : C.scared ? 'Esto echa humo. Me vuelvo a la nave.' : angry ? '¿Quién tiró eso? Ese viene conmigo.' : (C.dodge ?? 0) > (grid.tickNow ?? 0) ? 'Más alto, que esos palitos pinchan.' : N.lost ? 'Acá el cielo pega. Nos vamos.' : C.s === 'leave' ? N.aboard.length ? 'Nos vamos con lo nuestro. Vamos a volver.' : 'Ya vimos bastante. Por ahora.' : C.s === 'come' ? L.visits > 1 ? m.falls ? 'La última vez nos bajaron. Con cuidado.' : 'Otra vez este mundo. ¿Seguirán todos?' : 'Qué mundo raro: todo se mueve.'
    : !id ? big && N.aboard.length > 3 ? 'La bodega se va llenando. Todavía queda lugar.' : 'A ver a quién encontramos solo…' : C.s === 'seek' ? (WILD.has(id) && m.bold < 0.4 ? 'Ese tiene dientes. Con cuidado.' : id === 'human' ? 'Ese camina en dos patas. Quiero verlo de cerca.' : n > 2 ? 'De esos ya vimos varios. Uno más.' : 'De esos no conocemos casi nada.')
    : C.s === 'scan' ? 'Quieto, que no duele.' : C.s === 'lift' ? 'Despacio, que no se golpee.' : id === 'cow' ? 'Cuatro estómagos. ¿Para qué quiere tantos?' : id === 'human' ? 'Le late muy rápido. ¿Tendrá miedo?' : 'Qué bien armado está por dentro.';
  return { big, hp: left(C), hull: HULL[C.kind], does: C.scared && C.s === 'seek' ? 'Se vuelve a la nave nodriza' : N.lost && C.s === 'seek' ? DOES.leave : DOES[C.s], say, m, aboard, log: L, left: N.until - (grid.tickNow ?? 0), after: C.who && !holder(w, C.who)?.aloft ? C.who : null };
}
