// Los cocodrilitos con su madre. En la vida real la nidada queda junta en el agua bajita de la orilla, cada uno en lo suyo (toma
// sol, caza bichos, juega con los hermanos), y la madre es la que se queda cerca y acude si chillan; con las semanas se alejan
// cada vez más. Antes cada uno tenía un lugar fijo al lado de ella y la acompañaba en cada movimiento, como si fueran pegados.
// Acá cada uno decide (ai/critter-brain.js) y tiene su propia idea de cuánto es lejos: el valiente se anima más, el nervioso menos.
// Que la madre se aleje no lo mueve en el momento: tarda en darse cuenta, y nada hasta algún lugar cerca de ella, no a su costado.
import { mindOfC, die } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { tagAlong } from '../ai/tag-along.js';
import { mouthTo, meatAt } from './bite.js';
import { fed } from './vitals.js';
import { dryBody } from './waterline.js';
import { FIRST_LAND } from './biomes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { PHASE_DAYS } from './climate.js';

const CHILD = PHASE_DAYS * 4 * TICKS_PER_DAY * 0.75;                     // a esta edad deja a la madre (caimans.js)
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
const wetIn = (grid, L, x, y) => { const i = at(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === L.id; };
const dryAt = (grid, x, y) => { const i = at(grid, x, y); return i >= 0 && !grid.lakeWet?.[i] && grid.map.bio[i] >= FIRST_LAND && !grid.tree[i] && !grid.built[i] && grid.terrainPassable(Math.floor(x), Math.floor(y)); };
const sunny = env => !env.wet && env.hour >= 8.5 && env.hour < 17;

// ¿Le dio miedo algo hace un momento? Mirar algo con atención, u oler de lejos a un cazador, no alcanza (antes chillaba por cualquier cosa).
export const afraid = (o, tick) => (o.mem?.danger ?? []).some(d => tick - d.at < 30 && (d.w ?? 1) > 0.4);
// Hasta dónde se aleja de la madre sin ponerse nervioso.
export function reachOf(o, tick) {
  const m = mindOfC(o);
  return 2.5 + Math.min(1, (tick - (o.born ?? tick)) / CHILD) * 3.2 + m.bold * 1.4 - m.nervous * 0.6;
}
// ¿Llega derecho por el agua? Se perdona la tierra donde está parado y, si va a la orilla, la última casilla.
function byWater(grid, L, o, x, y, bank) {
  const d = Math.hypot(x - o.x, y - o.y), n = Math.ceil(d / 0.4);
  let wet = wetIn(grid, L, o.x, o.y);
  for (let k = 1; k <= n; k++) {
    const f = k / n, w = wetIn(grid, L, o.x + (x - o.x) * f, o.y + (y - o.y) * f);
    if (w) wet = true; else if (wet ? !(bank && d * (1 - f) < 1.4) : d * f > 1.8) return false;
  }
  return true;
}
// Un lugar del agua cerca de (cx, cy): prefiere lo bajito y lo que le queda de frente (para no dar media vuelta).
function pool(grid, rng, L, o, cx, cy, r) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 14; k++) {
    const a = rng() * 6.283, q = r * Math.sqrt(rng()), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
    if (d < 0.5 || !wetIn(grid, L, x, y) || !byWater(grid, L, o, x, y, false)) continue;
    const s = (dx * (o.hx ?? 1) + dy * (o.hy ?? 0)) / d * 0.7 - Math.min(4, Math.max(0, grid.lakeRank[at(grid, x, y)] - (L.shown ?? 0) - 1)) * 0.35 + rng() * 0.5;
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
// Un lugar seco pegado al agua, libre, para echarse al sol.
function bank(grid, rng, L, o, m, reach, env) {
  const near = env.near(o, 5).filter(c => c !== o && c.k === 'caiman');
  for (let k = 0; k < 40; k++) {
    const x = o.x + (rng() - 0.5) * 9, y = o.y + (rng() - 0.5) * 9;
    if (Math.hypot(x - m.x, y - m.y) > reach * 1.3 || !dryAt(grid, x, y) || !dryBody(grid, x, y, 0.3)) continue;   // (en seco donde se ve la orilla)
    if (![[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].some(([a, b]) => wetIn(grid, L, x + a, y + b))) continue;
    if (near.some(c => Math.hypot(c.x - x, c.y - y) < (c.young ? 0.45 : 0.95)) || !byWater(grid, L, o, x, y, true)) continue;
    return [x, y];
  }
  return null;
}
// Lo que caza: renacuajos, alevines, ranitas y bichos que pasan bajito.
function bite(grid, o, r) {
  let best = null, bd = r;
  const see = c => { const d = gap(c, o); if (d < bd) { bd = d; best = c; } };
  for (const c of grid.critters) if (!c.gone && (c.k === 'tadpole' || (c.k === 'pfish' && (c.sz ?? 1) < 0.45) || (c.k === 'frog' && c.young))) see(c);
  for (const b of grid.bugs ?? []) if (!b.gone && (b.z ?? 0) <= 0.6 && b.k !== 'bee') see(b);
  return best;
}
function snack(grid, rng, o, m, tick) {
  if (tick % 30 || (o.vf ?? 1) >= 0.9) return;
  const best = bite(grid, o, 1.3);                                        // (se le tira encima: mide media casilla)
  if (best && rng() < 0.4) { mouthTo(o, { x: best.x, y: best.y }, 2); die(best, 'cocodrilo'); fed(o, best.k === 'frog' ? 0.25 : best.k === 'pfish' ? 0.2 : best.k === 'tadpole' ? 0.12 : 0.06); return; }
  if (m.meal == null || m.s !== 'eat') return;                            // o come de la presa de la madre
  const c = grid._w?.get(m.meal, 'Carcass'); if (!c || c.meat <= 0.3) return;
  const f = meatAt(grid._w, m.meal); if (Math.hypot(f.x - o.x, f.y - o.y) < 0.45 + f.r) { c.meat -= 0.3; fed(o, 0.08); }
}

const PACE = { drift: 0.006, bank: 0.011, hunt: 0.016, mom: 0.013, sib: 0.01, play: 0.018, hide: 0.03 };
function set(o, act, p, t) { o.act = act; o.tx = p[0]; o.ty = p[1]; o.t = t; }
function toMom(grid, rng, L, o, m, reach) {                              // a algún lugar cerca de ella, cada uno al suyo
  const p = pool(grid, rng, L, o, m.x, m.y, Math.max(1, reach * 0.55));
  set(o, 'mom', p ?? [m.x + (rng() - 0.5), m.y + 0.5], 900); o.mx = m.x; o.my = m.y; o.late = 0;   // (si no hay por agua, cruza por tierra)
}
function think(grid, rng, o, m, L, tick, env, reach) {
  const prey = (o.vf ?? 1) < 0.95 ? bite(grid, o, 4) : null, sibs = env.near(o, 6).filter(c => c !== o && c.k === 'caiman' && c.mom === m && !c.inMouth);
  const sun = sunny(env), dm = gap(m, o), ok = p => p && Math.hypot(p[0] - m.x, p[1] - m.y) <= reach ? p : null;
  const want = decide(o, tick, rng, {
    can: ['Hunt', 'Rest', 'Explore', 'Social', ...(sibs.length ? ['Play'] : [])], prey: prey && Math.hypot(prey.x - m.x, prey.y - m.y) < reach + 1 ? 1 : 0, huntBelow: 0.95,
    night: env.hour >= 22 || env.hour < 4, alone: Math.min(1, dm / reach), extra: { Rest: sun ? 0.6 : 0.12 },
  });
  if (want === 'Hunt' && prey) return set(o, 'hunt', [prey.x, prey.y], 160);
  if (want === 'Rest' && sun) { const p = bank(grid, rng, L, o, m, reach, env); if (p) return set(o, 'bank', p, 500 + Math.floor(rng() * 1200)); }
  if (want === 'Play') { const s = sibs[Math.floor(rng() * sibs.length)]; if (wetIn(grid, L, s.x, s.y)) return set(o, 'play', [s.x, s.y], 70 + Math.floor(rng() * 90)); }
  if (want === 'Social') {
    const s = sibs.length && (dm < reach * 0.6 || rng() < 0.6) ? sibs[Math.floor(rng() * sibs.length)] : null;
    if (!s) return toMom(grid, rng, L, o, m, reach);
    const p = pool(grid, rng, L, o, s.x, s.y, 0.9); if (p) return set(o, 'sib', p, 300);
  }
  const p = ok(pool(grid, rng, L, o, o.x, o.y, 2.6)) ?? pool(grid, rng, L, o, m.x, m.y, reach * 0.8);
  if (p) set(o, 'drift', p, 250 + Math.floor(rng() * 450)); else toMom(grid, rng, L, o, m, reach);
}

export function crocKid(grid, rng, o, m, L, tick, env, move) {
  const wet = () => wetIn(grid, L, o.x, o.y), dm = gap(m, o), reach = reachOf(o, tick);
  snack(grid, rng, o, m, tick);
  if (m.s === 'eat' && m.meal != null && (o.vf ?? 1) < 0.9) {            // la madre está comiendo: se arrima a la presa
    const f = meatAt(grid._w, m.meal);
    if (f && gap(f, o) < 5) { mouthTo(o, { ...f, y: f.y + 0.1 + ((o.ph ?? 0) % 2 > 1 ? 0.12 : 0) }, 0.02); o.s = wet() ? 'float' : 'walk'; o.act = null; return; }
  }
  const scared = afraid(o, tick) || o.cry > tick;
  if (scared && o.act !== 'hide') { set(o, 'hide', dm > 0.9 ? [m.x + (rng() - 0.5), m.y + 0.4] : [o.x, o.y], 160); o.late = 0; }   // con miedo, derecho a la madre
  if (dm <= reach * (o.act === 'bank' ? 1.5 : 1)) o.late = 0;                                           // ¿se fue lejos? tarda en darse cuenta (el nervioso, menos)
  else if (o.act !== 'mom' && o.act !== 'hide') {
    o.late ||= tick + 30 + Math.floor(rng() * 400 * (1.2 - mindOfC(o).nervous));
    if (tick >= o.late || dm > reach * 1.8) toMom(grid, rng, L, o, m, reach);
  }
  if (o.act === 'mom' && dm > reach && Math.hypot(m.x - (o.mx ?? m.x), m.y - (o.my ?? m.y)) > reach * 0.7) toMom(grid, rng, L, o, m, reach);   // ella siguió viaje
  if (o.act === 'mom' && dm < reach * 0.6) o.t = 0;                       // ya la ve cerca: sigue con lo suyo
  if (!PACE[o.act] || --o.t <= 0) think(grid, rng, o, m, L, tick, env, reach);
  if (o.act === 'hunt' && tick % 10 === 0) { const p = bite(grid, o, 4); if (p) { o.tx = p.x; o.ty = p.y; } else o.t = 0; }
  if (o.act === 'play' && tick % 15 === 0) { const s = env.near(o, 4).find(c => c !== o && c.k === 'caiman' && c.mom === m && !c.inMouth && wetIn(grid, L, c.x, c.y)); if (s) { o.tx = s.x; o.ty = s.y; } }
  const v = PACE[o.act] + (o.act === 'mom' ? Math.min(0.022, Math.max(0, dm - reach) * 0.006) : 0);
  const there = o.act === 'bank' && o.s === 'bask' || move(o, o.tx, o.ty, v);
  if (there && o.act === 'bank' && !wet()) { o.s = 'bask'; if (!sunny(env)) o.t = 0; return; }   // echado al sol
  o.s = wet() ? 'float' : 'walk';
  if (!there) return;
  if (o.act === 'drift' || o.act === 'hide') {                           // en el agua no se para: sigue a la deriva
    const p = pool(grid, rng, L, o, o.x, o.y, 1.8);
    if (p && Math.hypot(p[0] - m.x, p[1] - m.y) <= Math.max(reach, dm)) { o.tx = p[0]; o.ty = p[1]; } else o.t = 0;
  } else if (o.act !== 'hunt' && o.act !== 'play') o.t = 0;
}
// La madre se muda a otra laguna: van por tierra detrás de ella, cada uno a su paso.
export function crocKidTrek(o, m, tick, rng, move) {
  o.inMouth = false; o.s = 'walk'; o.act = null;
  const T = tagAlong(o, m, tick, rng, 0.014, { max: 0.035 });
  if (T.go) move(o, T.tx, T.ty, T.v);
}
// La madre, cuando no tiene apuro, da sus vueltas alrededor de la nidada: dónde está el montón.
export function brood(o, kids) {
  if (!kids?.length || (o.vf ?? 1) < 0.5) return null;
  let x = 0, y = 0; for (const c of kids) { x += c.x; y += c.y; }
  return { x: x / kids.length, y: y / kids.length };
}
export function kidDoing(c) {
  if (!c.mom || c.mom.gone) return 'solo';
  if (c.inMouth) return 'en la boca de su madre';
  if (c.s === 'bask') return 'echado al sol en la orilla';
  return { hunt: 'persiguiendo algo para comer', mom: 'volviendo cerca de su madre', sib: 'yendo con sus hermanos', play: 'jugando con un hermano', hide: 'asustado, yendo con su madre', bank: 'saliendo a tomar sol', drift: 'nadando por la orilla' }[c.act] ?? 'cerca de su madre';
}
export function kidThought(c) {
  if (c.k !== 'caiman' || !c.young || !c.mom || c.mom.gone || c.inMouth) return '';
  if (c.s === 'bask' && c.act === 'bank') return 'Qué lindo el solcito. Mamá anda por ahí: si pasa algo, grito.';
  return { mom: 'Mamá se fue para allá: voy, que me quedé lejos.', play: '¡A que te alcanzo!', sib: 'Voy con mis hermanos.', drift: 'Nado por lo bajito, a ver qué hay. Mamá está cerca.', hunt: '¡Algo se movió! Lo quiero atrapar.' }[c.act] ?? '';
}
