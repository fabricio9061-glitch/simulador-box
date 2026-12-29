// Almejas y erizos de mar: la vida quieta del fondo de la costa. Cada uno es un individuo, con su mente, su edad y sus padres.
// Cómo son los de verdad, y qué se tomó de ahí:
// · El erizo de mar camina muy despacio, con cientos de patitas de ventosa, y raspa algas con sus cinco dientes. Se junta donde hay comida,
//   se mete en un hueco cuando algo lo asusta y para las púas. Si nadie se los come, son tantos que dejan el fondo pelado de algas: por eso
//   donde hay nutrias marinas las praderas están sanas.
// · La almeja vive enterrada en la arena. Saca dos tubitos: por uno entra el agua, cuela el plancton y por el otro la tira. Si siente
//   temblar la arena cierra las valvas y se entierra más hondo. De chica todavía se corre; de grande casi no se mueve.
// · Los dos largan huevos en el agua y las crías viajan con la corriente unos días hasta que se asientan en el fondo. Casi todas se pierden.
// Un erizo o una almeja fuera del mar se reseca: vuelve arrastrándose, si llega.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=646';
import { fed } from './vitals.js';
import { eatAlgae, algaeOf } from './algae.js';
import { eatPlankton, planktonAt } from './plankton.js';
import { seaAt, seaBy } from './cold-shore.js';
import { seaBed, weedAt } from './sea-bed.js';
import { urchinClean, weedyCoral } from './corals.js?v=646';
import { parSnap } from './pond-life.js';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { scared, notices } from './critter-mind.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY, GROWN = 0.35 * YEAR, DRIFT = YEAR / 12, BATCH = YEAR / 8;
const CREEP = { urchin: 0.0035, clam: 0.0016 };
export const isShell = c => c.k === 'urchin' || c.k === 'clam';
export const newShell = (k, x, y, rng, extra = {}) => being({ k, x, y, z: 0, s: k === 'clam' ? 'feed' : 'graze', t: Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', tx: x, ty: y, sz: 1, ...extra });
// Cuántos entran en la costa: el erizo donde llega la luz, la almeja donde hay arena.
const homeOf = (b, k) => (k === 'clam' ? b.sandy : b.near ??= b.tiles.filter(i => b.far[i] <= 3));
export function shellRoom(grid, k) { const b = seaBed(grid); return b ? Math.min(80, Math.round(homeOf(b, k).length / (k === 'clam' ? 3 : 5))) : 0; }
const suits = (grid, b, k, x, y) => { const i = Math.floor(y) * grid.w + Math.floor(x); return k === 'clam' ? b.sand.has(i) : b.far[i] >= 1 && b.far[i] <= 3 && seaAt(grid, x, y); };
const taken = (grid, o, k, x, y, r = 0.45) => onesOf(grid, k).some(c => c !== o && c.k === k && !c.gone && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r);

// Un lugar cerca que le sirva. want: cuánto le gusta ese punto.
function spotNear(grid, rng, o, r, want) {
  const b = seaBed(grid); let best = null, top = -1e9; if (!b) return null;
  for (let n = 0; n < 16; n++) {
    const a = rng() * Math.PI * 2, d = r * (0.2 + rng() * 0.8), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d;
    if (!grid.inside(Math.floor(x), Math.floor(y)) || !suits(grid, b, o.k, x, y) || taken(grid, o, o.k, x, y)) continue;
    const s = want(x, y) - d * 0.05 + rng() * 0.2; if (s > top) { top = s; best = [x, y]; }
  }
  return best;
}
// Un pasito por el fondo. true: llegó, o ahí se termina el agua.
function creep(grid, o, v) {
  v *= o.sk ?? 1;
  const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy); if (d <= v) return true;
  const x = o.x + dx / d * v, y = o.y + dy / d * v; if (seaAt(grid, o.x, o.y) && !seaAt(grid, x, y)) return true;
  o.x = x; o.y = y; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}
export function shellStep(w, grid, rng, o, tick, env) {
  if (!seaAt(grid, o.x, o.y)) {                                          // afuera del mar: se arrastra hasta el agua, si la tiene cerca
    if (o.s !== 'dry') { o.s = 'dry'; o.t = 0; }
    if (--o.t <= 0) { o.t = 300; const p = seaBy(grid, o.x, o.y, 6); if (p) [o.tx, o.ty] = p; }
    creep(grid, o, CREEP[o.k] * 1.4); return;
  }
  if (o.s === 'dry') { o.s = 'hide'; o.t = 120; }
  if ((tick + (o.e ?? 0)) % 16 === 0 && o.s !== 'hide') {                  // tiembla el agua: alguien escarba al lado
    for (const m of env.divers ?? []) { const d = Math.hypot(m.x - o.x, m.y - o.y); if (d < 1.3 && notices(w, o, m, d, env.night)) { shellScare(o, m, tick); break; } }
  }
  if (o.s === 'walk') { if (creep(grid, o, CREEP[o.k]) || --o.t <= 0) { o.s = o.k === 'clam' ? 'feed' : 'graze'; o.t = 260 + Math.floor(rng() * 300); } return; }
  if (o.s === 'graze' && tick % 40 === (o.e ?? 0) % 40 && (o.vf ?? 1) < 0.97 && urchinClean(grid, o)) fed(o, 0.05);   // las algas que tapan a un coral
  else if (o.s === 'graze' && tick % 40 === (o.e ?? 0) % 40 && (o.vf ?? 1) < 0.97 && (weedAt(grid, o.x, o.y) || (rng() < 0.4 && algaeOf(grid, seaBed(grid)?.sea) > 0.3)) && eatAlgae(grid, seaBed(grid).sea, 0.02 * (o.sz ?? 1))) fed(o, 0.05);   // sin mata cerca agarra los pedazos que trae el agua
  if (o.s === 'feed') {
    if (tick % 40 === (o.e ?? 0) % 40 && (o.vf ?? 1) < 0.97 && eatPlankton(grid, o.x, o.y, 0.0025)) fed(o, 0.05);
    o.deep = Math.max(0, (o.deep ?? 0) - 0.0006);                         // tranquila, vuelve a asomar los tubitos
  }
  if (--o.t > 0) return;
  const here = o.k === 'clam' ? planktonAt(grid, o.x, o.y) > 0.04 : weedAt(grid, o.x, o.y) || weedyCoral(grid, o.x, o.y), hungry = (o.vf ?? 1) < 0.45;
  const want = decide(o, tick, rng, { can: ['Eat', 'Rest', 'Explore', 'Hide'], night: false, food: here ? 1 : 0, scale: o.k === 'clam' ? { Explore: o.young ? 0.5 : 0.08 } : { Explore: 0.7 } });
  if (want === 'Hide' || (want === 'Rest' && (o.ve ?? 1) < 0.5)) { o.s = 'hide'; o.t = 200 + Math.floor(rng() * 200); return; }
  if ((want === 'Eat' && !here) || want === 'Explore') {                   // acá no hay: se corre a donde haya (y con hambre, más lejos)
    const p = spotNear(grid, rng, o, hungry ? 6 : 2, (x, y) => (o.k === 'clam' ? planktonAt(grid, x, y) * 3 : weedAt(grid, x, y) ? 1.5 : weedyCoral(grid, x, y) ? 1.7 : 0));
    if (p) { o.s = 'walk'; [o.tx, o.ty] = p; o.t = 2600; o.deep = 0; return; }
  }
  o.s = o.k === 'clam' ? 'feed' : 'graze'; o.t = 260 + Math.floor(rng() * 400);
}
export function shellScare(o, from, tick) {
  scared(o, from.x, from.y, tick, from.k ?? null, 0.3);
  if (o.s === 'dry') return;
  o.s = 'hide'; o.t = 220; if (o.k === 'clam') o.deep = Math.min(1, (o.deep ?? 0) + 0.3);
}

// ---- una vez por día ----
export function shellDay(grid, rng, list, tick, cs) {
  const b = seaBed(grid); if (!b) return;
  const all = { urchin: [], clam: [] }; for (const c of list) if (isShell(c) && !c.gone) all[c.k].push(c);
  cs.larvae ??= [];
  for (const k of ['urchin', 'clam']) {
    for (const c of all[k]) if (c.young) { const a = tick - (c.born ?? 0); c.sz = Math.min(1, 0.3 + a / GROWN * 0.7 * Math.min(1, 0.6 + (c.vf ?? 0.5))); if (a > GROWN) { c.young = false; c.sz = 1; } }
    for (const f of all[k]) {                                            // la hembra larga los huevos si hay un macho cerca: el agua los junta
      if (f.sex !== 'F' || f.young || (f.vf ?? 0) < 0.55 || tick - (f.laid ?? -1e9) < BATCH || breedBlockC(f)) continue;
      const m = all[k].find(o => o.sex === 'M' && !o.young && Math.hypot(o.x - f.x, o.y - f.y) < 7); if (!m) continue;
      f.laid = tick; f.vf -= 0.08; const a = parSnap(f), z = parSnap(m) ?? a;
      for (let n = 1 + (rng() < 0.6 ? 1 : 0) + (rng() < 0.3 ? 1 : 0); n > 0; n--) cs.larvae.push([k === 'clam' ? 1 : 0, f.x, f.y, tick + DRIFT, a?.e ?? -1, z?.e ?? -1]);
    }
    // con la corriente llegan crías de otras costas: si acá casi no quedan, son las que la vuelven a poblar
    const room = shellRoom(grid, k), src = homeOf(b, k);
    if (src.length && !grid.lifeless && all[k].length < room * 0.25) for (let n = 0; n < 2; n++) { const i = src[Math.floor(rng() * src.length)]; cs.larvae.push([k === 'clam' ? 1 : 0, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, tick, -1, -1]); }
  }
  const later = [];
  for (const l of cs.larvae) {
    if (tick < l[3]) { later.push(l); continue; }
    const k = l[0] ? 'clam' : 'urchin', room = shellRoom(grid, k), n = all[k].length; if (rng() < (n / Math.max(1, room)) ** 2) continue;   // el fondo ya está ocupado: se pierde
    const o = { k, x: l[1], y: l[2] }, p = spotNear(grid, rng, o, 5, (x, y) => (k === 'urchin' && weedAt(grid, x, y) ? 0.6 : 0)); if (!p) continue;
    const pa = e => parSnap(all[k].find(c => c.e === e)), A = pa(l[4]), Z = pa(l[5]) ?? A;
    const c = newShell(k, p[0], p[1], rng, { young: true, born: tick, sz: 0.3, vf: 0.7, ...(A ? { par: [A, Z] } : {}) }); list.push(hatchTiny(c, tick)); all[k].push(c); if (A) (grid.eth ??= {}).criaSeAsienta = (grid.eth.criaSeAsienta ?? 0) + 1;
  }
  cs.larvae = later;
}
export function initShells(grid, rng, list, tick) {
  const b = seaBed(grid); if (!b) return;
  for (const k of ['urchin', 'clam']) {
    const src = homeOf(b, k), n = startFew(grid, Math.round(shellRoom(grid, k) * 0.75), 30); if (!src.length) continue;
    for (let q = 0, tries = 0; q < n && tries < n * 6; tries++) {
      const i = src[Math.floor(rng() * src.length)], x = i % grid.w + 0.2 + rng() * 0.6, y = ((i / grid.w) | 0) + 0.2 + rng() * 0.6; if (list.some(c => c.k === k && Math.hypot(c.x - x, c.y - y) < 0.5) || (k === 'urchin' && !weedAt(grid, x, y) && rng() < 0.6)) continue;
      q++; const young = rng() < 0.25; list.push(newShell(k, x, y, rng, { young, sz: young ? 0.4 + rng() * 0.4 : 1, born: tick - Math.floor((young ? 0.12 : 0.5 + rng() * 3) * YEAR), laid: tick - Math.floor(rng() * BATCH) }));
    }
  }
}
export function releaseShell(grid, k, x, y, rng, tick) {
  if (!grid.lakes?.some(L => L.sea)) return `${k === 'clam' ? 'Las almejas' : 'Los erizos de mar'} viven en el mar: en este mapa no hay mar`;
  let wet = false;
  for (let n = 0; n < 3; n++) {
    const X = x + 0.5 + (n ? (rng() - 0.5) * 1.1 : 0), Y = y + 0.5 + (n ? (rng() - 0.5) * 1.1 : 0); if (n && seaAt(grid, X, Y) !== seaAt(grid, x + 0.5, y + 0.5)) continue;
    const o = newShell(k, X, Y, rng, { vf: 0.7, sex: n % 2 ? 'M' : 'F', born: tick - Math.floor((0.5 + rng() * 2) * YEAR), out: 1 }); wet = seaAt(grid, X, Y); if (!wet) o.s = 'dry'; grid.critters.push(o);
  }
  return k === 'clam' ? (wet ? 'Unas almejas: se entierran en el fondo y cuelan el plancton' : 'Unas almejas fuera del mar: se cierran para no resecarse y buscan el agua') : wet ? 'Unos erizos de mar: caminan despacito comiendo algas' : 'Unos erizos de mar en seco: se arrastran hacia el agua';
}
// ---- la ficha ----
export function shellDoing(c) {
  if (c.k === 'urchin') return { graze: 'raspando algas con sus cinco dientes', walk: 'caminando por el fondo con sus patitas de ventosa', hide: 'quieto en un hueco, con las púas paradas', dry: 'fuera del agua: se está resecando y busca el mar' }[c.s] ?? 'en el fondo del mar';
  return { feed: 'enterrada en la arena, con los dos tubitos afuera, colando plancton', walk: 'corriéndose por la arena con su pie', hide: 'cerrada y bien enterrada: algo hizo temblar la arena', dry: 'fuera del agua: apretó las valvas para no resecarse' }[c.s] ?? 'enterrada en la arena';
}
export const shellInfo = (grid, c) => c.k === 'urchin'
  ? `<strong>${c.young ? 'Erizo de mar chico' : 'Erizo de mar'}</strong>${shellDoing(c)} · Vive en el fondo de la costa y come algas. Camina muy despacio y se junta con otros donde hay comida. Si son demasiados dejan el fondo pelado. Se lo come la nutria marina`
  : `<strong>${c.young ? 'Almeja chica' : 'Almeja'}</strong>${shellDoing(c)} · Vive enterrada en la arena, cerca de la playa. Cuela el agua y come el plancton que trae. Cuando siente temblar la arena se entierra más hondo. Se la come la nutria marina`;
