// Golondrinas. Viven en la isla todo el año. Cada pareja hace su nido de barro bajo el alero de una casa
// (si no hay casas, en las rocas de la sierra o en un árbol grande) y el nido queda ahí: al año siguiente vuelven al mismo.
// De día cazan al vuelo mariposas, moscas y saltamontes cerca del nido; al atardecer vuelven a dormir en él. Con lluvia esperan en el
// nido mientras aguanten, y con hambre salen de a ratos (braves): vuelan bajito y arrancan al pasar los bichos que se escondieron en las
// hojas y el pasto, o los que flotan en el agua. Se mojan, y vuelven al nido a secarse. Si les va bien, nacen de 2 a 4 pichones que asoman el pico pidiendo comida y los padres
// les llevan bichos; a los dos días ya vuelan. (En partidas viejas pueden quedar algunas de viaje: vuelven las que aguantaron el
// viaje (más los pichones de ese año): no aparecen de la nada.
import { onesOf } from './kinds.js';
import { being, gnat } from './being.js';
import { hatch } from './hatching.js';
import { PD, YEAR } from '../core/calendar.js?v=898';
import { mapArea } from './area.js';
import { breedBlockC } from '../ai/vitality.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC } from './critter-mind.js';
import { swallowWant, sits, appeal, clutch, leavesNest, learnRate, kidsOf, awakeAt, PELLETS, WARM, CHILL } from '../ai/swallow-mind.js';
import { learnSpot, bestSpot } from '../ai/spots.js';
import { mobStep } from '../ai/critter-ethology.js';
import { B, isWood } from './biomes.js';
import { solidAt } from './drawn-room.js';
import { strong } from './boughs.js';
import { spoil, cracks, leaveEgg, mudId } from './egg-fate.js';
// El nido de barro necesita una pared: el alero de una casa o la cara de un peñasco (en un árbol no se sostiene).
const rockNest = (x, y) => ({ x: x + 0.5, y: y + 0.7, z: ROCK_Z, on: 'rock' });
const ROCK_Z = 0.9;
const TREE_Z = 1.55;
const treeNest = (x, y) => ({ x: x + 0.5, y: y + 0.55, z: TREE_Z, on: 'tree2', ti: y * 100000 + x });   // en la horqueta de un árbol grande
// Nunca en el volcán (ni en su ladera: es ceniza caliente y se derrumba).
const volcanic = (grid, x, y) => !!grid.cone?.[y * grid.w + x] || (grid.volcanoes ?? []).some(v => Math.hypot(v.x - x, v.y - y) < 9) || (grid.lava?.[y * grid.w + x] ?? 0) > 0.02;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fly3(c, tx, ty, tz, v) {
  const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z += dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
export const swNests = grid => (grid.swallowNests ??= []);
const nestOf = (grid, o) => swNests(grid)[o.nest];
// Dónde se posa cada uno en el nido: los padres a los costados, los pichones adentro.
const seat = (n, o) => o.want === 'Brood' && n.eggs && !o.young ? [n.x, n.y, n.z + 0.05] : o.young && o.inNest ? [n.x + ((o.ph * 10 | 0) % 3 - 1) * 0.09, n.y, n.z - 0.03] : [n.x + (o.sex === 'F' ? -0.2 : 0.2), n.y, n.z + 0.1];   // con las patas en el borde

// Lugares para un nido: aleros de las casas, rocas de la sierra o árboles grandes, lejos de otros nidos.
// at: cerca de quién (la que se independiza no cruza la isla). Dos copas en aleros o árboles, a una casilla; dos peñascos, a dos y media, que cada uno trae su roca.
export function nestSpot(grid, w, rng, at = null) {
  const nests = swNests(grid), free = (x, y, r = 1.1) => !nests.some(n => !n.gone && Math.hypot(n.x - x, n.y - y) < (n.on === 'rock' && r > 2 ? 2.5 : Math.min(r, 1.1)));
  const holed = new Set((grid.critters ?? []).filter(c => !c.gone && c.home >= 0 && c.home != null).map(c => c.home));   // el árbol donde ya anida otra ave
  const spots = [];
  if (w) for (const e of w.query('Position', 'Structure')) {
    const st = w.get(e, 'Structure');
    if (st.kind !== 'hut' || st.igloo || st.pod || st.folk) continue;
    const p = w.get(e, 'Position');
    for (const side of [-1, 1]) spots.push({ x: p.x + side * 1.15, y: p.y + 0.9, z: 1.45, on: 'eave' });   // bajo el alero, a los costados
  }
  const ok = spots.filter(s => free(s.x, s.y) && (!at || Math.hypot(s.x - at.x, s.y - at.y) < 40));
  if (ok.length) return ok[Math.floor(rng() * ok.length)];
  for (let k = 0; k < 300; k++) {                                       // sin casas: una roca de la sierra o un árbol grande
    const R = 10 + k * 0.12, x = Math.floor(at ? at.x + (rng() - 0.5) * 2 * R : rng() * grid.w), y = Math.floor(at ? at.y + (rng() - 0.5) * 2 * R : rng() * grid.h), i = y * grid.w + x;
    if (!grid.inside(x, y)) continue; const bio = grid.map.bio[i];
    if (volcanic(grid, x, y) || (bio === B.frost && k < 280)) continue;   // en la nieve no hay bichos que cazar
    if (strong(grid, i) && !holed.has(i) && !grid.tree[i + grid.w] && rng() < 0.5 && free(x + 0.5, y + 0.55)) return treeNest(x, y);
    if ((bio === B.mountain || bio === B.hills) && !grid.tree[i]) {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const b = grid.inside(x + dx, y + dy) ? grid.map.bio[(y + dy) * grid.w + x + dx] : B.deep; return b === B.savanna || b === B.meadow || isWood(b); });
      if ((near || k > 200) && !grid.ore?.[y * grid.w + x] && !grid.ore?.[y * grid.w + x + 1] && !grid.ore?.[y * grid.w + x - 1] && ![-1, 0, 1].some(d => solidAt(grid, i + d) || grid.herb?.[i + d]) && free(x + 0.5, y + 0.7, 2.5)) return rockNest(x, y);
    }
  }
  return null;
}
// El que pone quien juega (bird-homes.js): el alero, el árbol grande o el peñasco más cercano a (tx, ty), con las mismas reglas de arriba, o null.
export function mudSpot(grid, w, tx, ty, reach = 3) {
  const nests = swNests(grid), free = (x, y, r = 1.1) => !nests.some(n => !n.gone && Math.hypot(n.x - x, n.y - y) < (n.on === 'rock' && r > 2 ? 2.5 : 1.1));
  const holed = new Set([...(grid.critters ?? []).filter(c => !c.gone && c.home >= 0 && c.home != null).map(c => c.home), ...(grid.bareNests ?? []).map(n => n.i)]), out = [], add = s => out.push([Math.hypot(s.x - tx - 0.5, s.y - ty - 0.5), s]);
  if (w) for (const e of w.query('Position', 'Structure')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (st.kind !== 'hut' || st.igloo || st.pod || st.folk || Math.hypot(p.x - tx, p.y - ty) > reach + 1) continue;
    for (const side of [-1, 1]) if (free(p.x + side * 1.15, p.y + 0.9)) add({ x: p.x + side * 1.15, y: p.y + 0.9, z: 1.45, on: 'eave' });
  }
  for (let y = ty - reach; y <= ty + reach; y++) for (let x = tx - reach; x <= tx + reach; x++) {
    if (!grid.inside(x, y) || Math.hypot(x - tx, y - ty) > reach || volcanic(grid, x, y)) continue; const i = y * grid.w + x, bio = grid.map.bio[i];
    if (strong(grid, i)) { if (!holed.has(i) && !grid.tree[i + grid.w] && free(x + 0.5, y + 0.55)) add(treeNest(x, y)); }
    else if ((bio === B.mountain || bio === B.hills) && !grid.tree[i] && ![-1, 0, 1].some(d => grid.ore?.[i + d] || solidAt(grid, i + d) || grid.herb?.[i + d]) && free(x + 0.5, y + 0.7, 2.5)) add(rockNest(x, y));
  }
  return out.sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
}
// ¿El nido sigue en pie? (la casa no se quemó ni se derribó, el árbol no se taló)
function nestStands(grid, w, n) {
  if (n.on === 'tree') return false;                                     // los de antes, en árboles, se caen y se rehacen
  if (n.on === 'tree2') { const x = Math.floor(n.x), y = Math.floor(n.y); return strong(grid, y * grid.w + x); }   // mientras el árbol esté en pie (en un cactus o una mata, sin ramas, quedaba en el aire: lo rehacen)
  if (n.on === 'rock') return !volcanic(grid, Math.floor(n.x), Math.floor(n.y));
  if (!w) return true;
  for (const e of w.query('Position', 'Structure')) {
    if (w.get(e, 'Structure').kind !== 'hut') continue;
    const p = w.get(e, 'Position');
    if (Math.abs(Math.abs(n.x - p.x) - 1.15) < 0.05 && Math.abs(n.y - p.y - 0.9) < 0.05) return true;
  }
  return false;
}
const newBird = (grid, rng, nest, sex, extra = {}) => {
  const n = swNests(grid)[nest];
  return being({ k: 'swallow', nest, sex, born: (grid.tickNow ?? 0) - Math.floor(rng() * 2 * YEAR), x: n.x + (rng() - 0.5) * 30, y: grid.h + 3, z: 3, s: 'come', t: 0, face: 1, ph: rng() * 6, tx: n.x, ty: n.y, tz: 1.2, ...extra });
};
// Una pareja que llega a la isla: busca un nido libre (el de otros años) o hace uno nuevo.
export function settlePair(grid, w, rng, list, at = null, here = null, pair = null) {
  const nests = swNests(grid), used = new Set(list.filter(c => c.k === 'swallow' && !c.gone && !c.young).map(c => c.nest));
  let k = nests.findIndex((n, j) => !n.gone && !used.has(j) && (!at || Math.hypot(n.x - at.x, n.y - at.y) < 12));
  if (k < 0) {
    const spot = at ?? nestSpot(grid, w, rng);
    if (!spot) return false;
    nests.push({ ...spot, built: false }); k = nests.length - 1;
  }
  if (here) {                                                         // soltadas con la herramienta: aparecen donde se tocó
    const n = nests[k];
    for (const sex of ['M', 'F']) list.push(newBird(grid, rng, k, sex, { x: here[0] + (rng() - 0.5), y: here[1] + (rng() - 0.5), z: 1.2, s: 'home', tx: n.x, ty: n.y, tz: n.z }));
    return true;
  }
  if (pair) {                                                          // vuelven del sur las mismas golondrinas (si falta una, llega otra de afuera)
    const n = nests[k];
    for (const [i, sex] of ['M', 'F'].entries()) {
      const b = pair.find(o => o.sex === sex);
      if (b) Object.assign(b, { away: false, nest: k, x: n.x + (rng() - 0.5) * 30, y: grid.h + 3 + i * 0.6, z: 3, s: 'come', t: 0, tx: n.x, ty: n.y, tz: 1.2 });
      else list.push(newBird(grid, rng, k, sex, { y: grid.h + 3 + i * 0.6 }));
    }
    return true;
  }
  list.push(newBird(grid, rng, k, 'M'), newBird(grid, rng, k, 'F', { y: grid.h + 3.6 }));
  return true;
}

// ¿Sale a buscar comida aunque llueva? Lo decide cada una: la valiente antes, la nerviosa recién cuando el hambre aprieta, y antes todavía
// si en el nido hay pichones que piden. No sale empapada; si ya salió, sigue hasta que comió bien o se mojó demasiado (de verdad cazan
// así con mal tiempo: bajo, sobre el agua y contra las plantas, y picotean lo que está posado).
const SOAK = 1 / 420, DRYING = 1 / 260;                                 // por tick: cuánto se moja afuera y cuánto se seca en el nido
function braves(o, hungryKid) {
  const m = mindOfC(o), soak = o.soak ?? 0, out = o.s === 'fly', limit = 0.5 + m.bold * 0.15 - m.nervous * 0.15 + (hungryKid ? 0.2 : 0);
  return out ? soak < 1 && ((o.vf ?? 1) < 0.85 || !!o.bug) : soak < 0.15 && (o.vf ?? 1) < limit;
}

// En cada nido vive una sola pareja. De verdad la que crece no se queda con los padres: al hacerse grande se va. El macho busca un lugar y
// empieza su copa; la hembra elige a un macho solo, mejor si no nació en el mismo nido. Si no hay nadie, la hembra empieza la suya y espera.
function ownNest(grid, w, rng, birds) {
  const nests = swNests(grid), seats = new Map();
  for (const b of birds) if (!b.young && b.s !== 'leave' && b.s !== 'come') { const k = b.nest * 2 + (b.sex === 'F' ? 1 : 0), o = seats.get(k); if (!o || (b.born ?? 0) < (o.born ?? 0)) seats.set(k, b); }   // la más vieja se queda
  const has = (j, sex) => seats.get(j * 2 + (sex === 'F' ? 1 : 0));
  const go = (b, j) => { if (has(b.nest, b.sex) === b) seats.delete(b.nest * 2 + (b.sex === 'F' ? 1 : 0)); b.from ??= b.nest; b.nest = j; seats.set(j * 2 + (b.sex === 'F' ? 1 : 0), b); if (b.s === 'roost') b.s = 'home'; };
  for (const b of birds) {
    if (b.young || b.s === 'leave' || b.s === 'come' || b.bug) continue;
    const extra = has(b.nest, b.sex) !== b, other = b.sex === 'F' ? 'M' : 'F';
    if (!extra && (has(b.nest, other) || nests[b.nest]?.eggs || birds.some(c => c.young && c.nest === b.nest))) continue;   // ya tiene pareja, o cría que cuidar
    let best = -1, bs = b.sex === 'F' ? Math.max(0.1, 0.55 - (b.looks = (b.looks ?? 0) + 1) * 0.004) : -9;   // cuanto más tiempo sola, menos exige
    for (let j = 0; j < nests.length; j++) {                              // uno solo del otro sexo, sin ser del mismo nido
      const m = has(j, other); if (nests[j].gone || j === b.nest || !m || has(j, b.sex) || (m.from ?? m.nest) === (b.from ?? b.nest)) continue;
      const d = Math.hypot(nests[j].x - b.x, nests[j].y - b.y); if (d > (extra ? 60 : 45)) continue; const v = b.sex === 'F' ? appeal(b, m) : -d; if (v > bs) { bs = v; best = j; }
    }
    if (best >= 0 && (extra || b.sex === 'F')) { const m = has(best, other); b.looks = undefined; if (b.sex === 'F') { b.exE = m.e; m.exE = b.e; } go(b, best); continue; }   // de dos solos, se muda ella
    if (!extra) continue;
    let k = nests.findIndex((n, j) => !n.gone && !has(j, 'M') && !has(j, 'F') && Math.hypot(n.x - b.x, n.y - b.y) < 40);   // una copa vieja, vacía: la arregla
    if (k < 0) { const n = nestSpot(grid, w, rng, nests[b.nest]); if (!n) continue; nests.push({ ...n, built: false }); k = nests.length - 1; }
    go(b, k);
  }
}
const count = (grid, k, n = 1) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + n; };
// Cada 50 ticks: los nidos, los huevos y las parejas. Qué hace cada una lo decide ella (ai/swallow-mind.js).
export function keepSwallows(grid, w, rng, list, env, cs) {
  const { phase, sd, hour, tick } = env, birds = list.filter(c => c.k === 'swallow' && !c.gone && !c.away);
  const nests = swNests(grid);
  for (const n of nests) if (n.on === 'rock' && n.z !== ROCK_Z) n.z = ROCK_Z;   // nidos de antes: a la altura del saliente del peñasco
  for (let j = 0; j < nests.length; j++) if (!nests[j].gone && !nestStands(grid, w, nests[j])) nests[j].gone = true;   // se cayó con la casa o el árbol
  for (const b of birds) if (nests[b.nest]?.gone && b.s !== 'leave') { const n = nestSpot(grid, w, rng); if (n) { nests.push({ ...n, built: false }); b.nest = nests.length - 1; } }
  let news = null;
  if (cs.swInit == null) {                                              // el primer año: las que vienen del sur
    cs.swInit = true; cs.swSouth = clamp(Math.round(mapArea(grid.w, grid.h) / 2400), 4, 12);
  }
  // llegan las que venían en viaje, de a parejas
  const away = list.filter(c => c.k === 'swallow' && c.away && !c.gone);
  if ((cs.swSouth > 0 || away.length) && hour >= 9 && hour < 16) {
    const n = cs.swSouth ?? 0;
    cs.swSouth = 0;
    let back = 0;
    for (let k = 0; k < n; k++) if (rng() < 0.85) back++;
    let pairs = 0;
    for (let k = 0; k + 1 < back; k += 2) if (settlePair(grid, w, rng, list)) pairs++;   // (las que llegan por primera vez)
    const alive = away.filter(b => { if (rng() < 0.85) return true; die(b, 'viaje al sur'); return false; });   // las que aguantaron el viaje
    const ms = alive.filter(b => b.sex === 'M'), fs = alive.filter(b => b.sex !== 'M');
    while (ms.length || fs.length) {                                    // de a parejas (las de antes, si pueden)
      const pair = [ms.shift(), fs.shift()].filter(Boolean);
      if (settlePair(grid, w, rng, list, null, null, pair)) pairs++; else { for (const b of pair) b.away = true; break; }
    }
    if (pairs) news = `Llegaron ${pairs * 2} golondrinas: arreglan sus nidos de barro bajo los aleros`;
  }
  // los huevos: los calienta el que está echado; si pasan muchas horas solos, se enfrían y se pierden
  for (let j = 0; j < nests.length; j++) {
    const n = nests[j]; if (!n.eggs) { continue; }
    const pa = birds.filter(b => b.nest === j && !b.young); if (n.warm == null) n.warm = Math.min(WARM, Math.max(0, (tick - (n.laid ?? tick)) * 0.7));
    if (pa.some(b => b.s === 'roost' && (b.want === 'Brood' || b.want === 'Sleep' || b.want === 'Rest'))) { n.warm += 50; n.cool = Math.max(0, (n.cool ?? 0) - 100); if (cracks(rng, 'swallow', pa[0], 50 / WARM * n.eggs)) { n.eggs--; leaveEgg(grid, 'swallow', 'broken', tick, { nest: mudId(n) }); if (!n.eggs) { n.warm = n.cool = n.cc = undefined; continue; } } } else { n.cool = (n.cool ?? 0) + 50; n.cc = (n.cc ?? 0) + 50; }
    if (n.gone || n.cool > CHILL) { if (!n.gone) for (let q = 0; q < n.eggs; q++) leaveEgg(grid, 'swallow', 'rot', tick, { nest: mudId(n), cold: 1 }); n.eggs = 0; n.warm = n.cool = undefined; if (!n.gone) count(grid, 'golondrinaFrio'); continue; }
    if (n.warm < WARM) continue;
    const bad = (n.cc ?? 0) / (WARM + (n.cc ?? 0)); let chicks = 0;
    for (let k = 0; k < n.eggs; k++) { const why = spoil(rng, 'swallow', bad); if (why) leaveEgg(grid, 'swallow', why, tick, { nest: mudId(n), ...(why === 'rot' && bad > 0.2 ? { cold: 1 } : {}) }); else chicks++; }
    n.eggs = 0; n.warm = n.cool = n.cc = undefined; if (!chicks) continue;
    for (let k = 0; k < chicks; k++) { const c = hatch(being({ k: 'swallow', nest: j, sex: rng() < 0.5 ? 'M' : 'F', young: true, inNest: true, x: n.x, y: n.y, z: n.z, s: 'roost', t: 0, face: 1, ph: (k % 3) * 0.1 + 0.05 + Math.floor(rng() * 19) * 0.3, born: tick, vf: 0.7 }), tick, k); [c.x, c.y, c.z] = seat(n, c); list.push(c); }
    count(grid, 'golondrinaNacen', chicks);
    news ??= `${chicks === 1 ? 'Nació un pichón' : `Nacieron ${chicks} pichones`} de golondrina en un nido de barro: ${chicks === 1 ? 'asoma' : 'asoman'} el pico pidiendo comida`;
  }
  for (const b of birds) if (b.young && !b.inNest && tick - (b.born ?? 0) > 3 * TICKS_PER_DAY) b.young = false;   // los del año ya son grandes
  if (hour >= 6.5 && hour < 19) ownNest(grid, w, rng, birds);
  // ¿pone? cada una a su tiempo, según cómo le va
  if (hour >= 6 && hour < 12) for (let j = 0; j < nests.length; j++) {
    const n = nests[j]; if (n.gone || n.eggs || !n.built) continue;
    const pa = birds.filter(b => b.nest === j && b.s !== 'leave'), f = pa.find(b => b.sex === 'F' && !b.young), m = pa.find(b => b.sex === 'M' && !b.young);
    if (!f || !m || pa.some(b => b.young && b.inNest)) continue;
    const eggs = clutch(f, m, n, env, (tick % YEAR) / YEAR); if (!eggs) continue;
    if (n.bredYear === env.year) n.twice = env.year; n.bredYear = env.year; n.eggs = eggs; n.laid = tick; n.warm = 0; n.cool = 0; n.cc = 0; count(grid, 'golondrinaPone');
    news ??= `Una golondrina puso ${eggs === 1 ? 'un huevo' : `${eggs} huevos`} en su nido de barro`;
  }
  for (const b of birds) if (b.young && b.inNest && leavesNest(b, (tick - (b.born ?? tick)) / TICKS_PER_DAY) && awakeAt(b, hour) && !env.wet) { b.inNest = false; b.s = 'fly'; b.t = 0; b.tx = b.x; b.ty = b.y + 2; b.tz = 1.2; }   // ya vuelan
  return news;
}

// Lo que se puede arrancar al pasar cuando llueve: moscas y mariposas posadas en las hojas o el pasto, y las que cayeron al agua. A las
// moscas que quedaron casi solas (lone, flies.js) no las encuentra: si no, se acabarían.
const hiding = b => (gnat(b) && !b.lone && (b.s === 'rest' || b.s === 'float' || b.s === 'buzz')) || (b.k === 'butterfly');

export function swallowStep(grid, rng, o, env, cs) {
  const n = nestOf(grid, o);
  if (o.s === 'fly' && env.wet) o.soak = Math.min(1, (o.soak ?? 0) + SOAK); else if (o.soak) o.soak = Math.max(0, o.soak - DRYING);
  if (o.s === 'leave') {
    if (fly3(o, o.tx, o.ty, 4, 0.2) || o.y > grid.h + 6) { o.away = true; o.s = 'south'; o.x = -60; o.y = -60; o.z = 0; o.prey = null; o.inNest = false; }   // la misma golondrina, fuera del mapa
    return;
  }
  if (!n) { o.gone = true; return; }
  if (o.young && o.inNest) { [o.x, o.y, o.z] = seat(n, o); o.s = 'roost'; return; }
  if (o.s === 'come') { if (fly3(o, n.x, n.y + 1.5, 1.6, 0.2)) { o.s = 'fly'; n.built = true; o.t = 0; } return; }
  if (o.s === 'home') { const [x, y, z] = seat(n, o); if (fly3(o, x, y, z, 0.18)) { o.s = 'roost'; o.face = o.sex === 'F' ? 1 : -1; } return; }
  const brave = () => !env.wet || braves(o, kidsOf(grid, o).some(c => (c.vf ?? 1) < 0.6));
  if (o.s === 'roost') {
    [o.x, o.y, o.z] = seat(n, o);
    if ((env.tick + (o.e ?? 0)) % 40 === 0 && !sits(swallowWant(grid, rng, o, env, n, brave()))) { o.s = 'fly'; o.t = 0; o.tx = o.x + (rng() - 0.5) * 3; o.ty = o.y + 1.5; o.tz = 1.4; }
    return;
  }
  if (mobStep(grid, rng, o, n, env.tick, fly3)) return;   // un águila cerca de los nidos: entre todas la corren
  if (o.prey && (o.prey.gone || o.prey.net != null || (!env.wet && o.prey.s === 'sit' && o.prey.k !== 'butterfly'))) o.prey = null;
  if (o.bug) {                                                           // con el bicho en el pico, derecho al nido
    const kids = onesOf(grid, 'swallow').filter(c => c.k === 'swallow' && c.young && c.inNest && c.nest === o.nest && !c.gone);
    if (!kids.length) { o.bug = false; return; }
    if (!fly3(o, n.x, n.y, n.z ?? 1, 0.19)) return;
    fed(kids.reduce((a, c) => ((c.vf ?? 1) < (a.vf ?? 1) ? c : a)), 0.3); o.feedAt = env.tick; o.bug = false; o.t = 0;
    return;
  }
  if (o.den) return mudTrip(grid, rng, o, n);
  if (o.prey) {
    const p = o.prey;
    if (fly3(o, p.x, p.y, Math.max(0.15, p.z ?? 0.3), 0.19)) {
      if (rng() < (env.wet ? 0.4 : 0.55)) {                              // con lluvia se le escapan más
        die(p, 'golondrina'); fed(o, 0.3); o.ate = (o.ate ?? 0) + 1; o.gotAt = env.tick; learnRate(o, true); learnSpot(o, o.x, o.y, 0.12, env.tick);
        const chick = onesOf(grid, 'swallow').find(c => c.k === 'swallow' && c.young && c.inNest && c.nest === o.nest && !c.gone && (c.vf ?? 1) < 0.9);
        if (chick) o.bug = true;                                          // le lleva el bicho al pichón
      }
      o.prey = null; o.t = 25 + Math.floor(rng() * 40);
      o.tx = o.x + (rng() - 0.5) * 10; o.ty = o.y + (rng() - 0.5) * 8; o.tz = 1 + rng() * 1.5;
    }
    return;
  }
  if (!fly3(o, o.tx, o.ty, o.tz, 0.17) && --o.t > 0) return;            // vuelo en curvas rápidas
  const low = env.wet ? 0.3 + rng() * 0.4 : 0.6 + rng() * 1.8, tick = env.tick, want = swallowWant(grid, rng, o, env, n, brave()); o.follow = undefined;
  const go = (x, y, z, t) => { o.tx = Math.max(1, Math.min(grid.w - 2, x)); o.ty = Math.max(1, Math.min(grid.h - 2, y)); o.tz = z; o.t = t; };
  if (sits(want)) { o.s = 'home'; o.prey = null; return; }
  if (want === 'Den') { const at = mudAt(grid, rng, n); if (at) { o.den = 1; go(at[0], at[1], 0.06, 900); return; } n.mud = PELLETS; n.built = true; return; }   // sin barro cerca, la arma con pasto y tierra
  if (want === 'Call') { const a = tick * 0.05 + (o.ph ?? 0); go(n.x + Math.cos(a) * 3.5, n.y + 1 + Math.sin(a) * 2.2, 1.6 + rng() * 0.8, 40); return; }   // vueltas cantando sobre su lugar
  const leash = n.eggs || kidsOf(grid, o).length ? 16 : want === 'Hunt' && (o.vf ?? 1) < 0.5 ? 60 : 30;   // con cría no se aleja; con hambre, lo que haga falta
  go(o.x + (rng() - 0.5) * 9, o.y + (rng() - 0.5) * 7, low, 30 + Math.floor(rng() * 40));
  if (Math.hypot(o.tx - n.x, o.ty - n.y) > leash) go(o.x + (n.x - o.x) * 0.4 + (rng() - 0.5) * 6, o.y + (n.y + 1 - o.y) * 0.4 + (rng() - 0.5) * 5, low, 50);
  if (want !== 'Hunt') return;
  let bd = 6, fd = 12, far = null;                                      // de cerca distingue a cada bicho; de más lejos, solo dónde se amontonan
  for (const b of grid.bugs ?? []) {
    if (b.gone || b.net != null) continue; const d = Math.hypot(b.x - o.x, b.y - o.y); if (d > 12) continue;
    if (!(env.wet && hiding(b)) && !(b.k === 'butterfly' || (b.k === 'spider' && b.s === 'drift') || (gnat(b) && b.s !== 'rest') || (b.k === 'bee' && b.s !== 'sit') || (b.k === 'dragonfly' && b.s === 'fly' && rng() < 0.15) || (b.k === 'hopper' && b.s === 'hop') || (b.k === 'termite' && b.s === 'wing'))) continue;   // también abejas en vuelo
    if (d < bd && rng() < 0.6) { bd = d; o.prey = b; } else if (d < fd && gnat(b) && !b.lone) { fd = d; far = b; }
  }
  if (o.prey) return;
  learnRate(o, false);
  if (far) { go(far.x, far.y, 0.8, 60); return; }
  const lucky = onesOf(grid, 'swallow').find(q => q.k === 'swallow' && q !== o && !q.gone && !q.away && tick - (q.gotAt ?? -1e9) < 150 && Math.hypot(q.x - o.x, q.y - o.y) < 22 && Math.hypot(q.x - n.x, q.y - n.y) < leash);
  if (lucky && rng() < 0.7) { o.follow = true; go(lucky.x + (rng() - 0.5) * 3, lucky.y + (rng() - 0.5) * 3, low, 90); return; }   // aquella está comiendo: va para allá
  learnSpot(o, o.x, o.y, -0.02, tick);
  const p = bestSpot(o, tick, 90); if (p && rng() < 0.7 && Math.hypot(p[0] - n.x, p[1] - n.y) < leash) { go(p[0] + (rng() - 0.5) * 4, p[1] + (rng() - 0.5) * 4, low, 160); return; }
  if ((o.vf ?? 1) < 0.7) { const a = rng() * 6.283, x = o.x + Math.cos(a) * 13, y = o.y + Math.sin(a) * 13; if (Math.hypot(x - n.x, y - n.y) < leash) go(x, y, low, 90); }   // y si no, prueba en otro lado
}
// Dónde junta barro: la orilla más cercana al nido, si hay una a mano.
function mudAt(grid, rng, n) {
  if (n.wx != null && grid.lakeWet?.[Math.floor(n.wy - 0.9) * grid.w + Math.floor(n.wx)] !== 0) return n.wx < 0 ? null : [n.wx, n.wy];
  let best = null, bd = 1e9; const X = Math.floor(n.x), Y = Math.floor(n.y);
  for (let y = Math.max(1, Y - 34); y < Math.min(grid.h - 1, Y + 34); y++) for (let x = Math.max(1, X - 34); x < Math.min(grid.w - 1, X + 34); x++) {
    const d = (x - X) ** 2 + (y - Y) ** 2; if (d >= bd || d > 34 * 34) continue; const i = y * grid.w + x;
    if (grid.passable(x, y) && !grid.lakeWet?.[i] && grid.lakeWet?.[i - grid.w] && !grid.lakes[grid.lakeId[i - grid.w]]?.sea && !solidAt(grid, i)) { bd = d; best = [x + 0.5, y + 0.35]; }
  }
  [n.wx, n.wy] = best ?? [-1, 1]; return best;
}
// Una bolita de barro: baja a la orilla, la junta con el pico y la pega en el borde de la copa.
function mudTrip(grid, rng, o, n) {
  if (n.built) { o.den = undefined; o.t = 0; return; }
  if (o.den === 1) { if (fly3(o, o.tx, o.ty, 0.06, 0.17)) { o.den = 3; o.t = 30; } else if (--o.t <= 0) o.den = undefined; return; }
  if (o.den === 3) { if (--o.t <= 0) o.den = 2; return; }
  const [x, y, z] = seat(n, o); if (!fly3(o, x, y, z, 0.16)) return;
  o.den = undefined; o.pellets = (o.pellets ?? 0) + 1; n.mud = (n.mud ?? 0) + 1; o.t = 0; o.tx = o.x + (rng() - 0.5) * 2; o.ty = o.y + 1; o.tz = 1.3;
  if (n.mud >= PELLETS) { n.built = true; count(grid, 'golondrinaNido'); }
}
// Herramienta: soltar una pareja que hace su nido cerca de donde se tocó.
export function releaseSwallows(grid, w, rng, list, x, y) {
  const near = nestSpot(grid, w, rng);
  if (near && near.on === 'eave' && Math.hypot(near.x - x, near.y - y) < 12) return settlePair(grid, w, rng, list, near, [x + 0.5, y + 0.5]);
  let best = null, bd = 7;                                              // sin casas cerca: la roca más cercana, o un peñasco donde se tocó
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy), i = ty * grid.w + tx;
    if (d < bd && grid.inside(tx, ty) && !volcanic(grid, tx, ty) && (grid.tree[i] || grid.map.bio[i] === B.mountain || grid.map.bio[i] === B.hills)) { bd = d; best = grid.tree[i] ? treeNest(tx, ty) : rockNest(tx, ty); }
  }
  if (!best && !(grid.passable(x, y) && !volcanic(grid, x, y))) best = near;   // en el agua o en el volcán no hay dónde pegar el barro: vuelan al mejor lugar que haya
  return settlePair(grid, w, rng, list, best ?? rockNest(x, y), [x + 0.5, y + 0.5]);
}
export function swallowText(grid, b) {
  const n = nestOf(grid, b), where = n?.on === 'eave' ? 'bajo el alero de una casa' : n?.on === 'tree2' ? 'en la horqueta de un árbol' : 'bajo el saliente de un peñasco';
  const doing = b.young && b.inNest ? `pichón en el nido ${where}: pide comida con el pico abierto` : b.s === 'roost' && grid.weather === 'rain' && b.soak > 0.1 ? 'secándose en su nido' : b.s === 'roost' ? b.want === 'Brood' ? `empollando en su nido ${where}` : b.want === 'Sleep' ? `durmiendo en su nido ${where}` : `descansando en su nido ${where}` : b.s === 'home' ? 'volviendo al nido' : b.den ? b.den === 2 ? 'llevando una bolita de barro al nido' : 'juntando barro en la orilla' : b.want === 'Call' && b.s === 'fly' ? 'cantando en vueltas sobre su lugar, a ver si alguna se acerca' : b.s === 'fly' && grid.weather === 'rain' ? 'cazando bajo la lluvia, bajito: arranca los bichos escondidos en las hojas, y después vuelve a secarse' : b.s === 'leave' ? 'migrando al sur' : b.s === 'come' ? 'llegando del sur' : b.ate ? `cazando al vuelo: atrapó ${b.ate} bichos` : 'volando bajo y rápido';
  return `<strong>${b.young ? 'Golondrina joven' : 'Golondrina'}</strong>${doing} · Caza mariposas, moscas y saltamontes en el aire; hace su nido de barro ${where}, y cría si le va bien`;
}
