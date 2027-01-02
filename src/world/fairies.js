// Las hadas. Las pidió el dueño el 1 ene: «quiero investigues en google como eran [...] pero solo en el menú no estarán en el mundo». Nunca llegan solas.
// Cómo eran en las leyendas de verdad (en.wikipedia.org/wiki/Fay, rte.ie/brainstorm/2025/0903/1531549-folklore-fairy-belief-ireland,
// mentalfloss.com/culture/folklore-mythology/superstitions-about-fairies), y qué se tomó de ahí:
// · Eran como personas, pero chicas, y algunas andaban descalzas. Casi nunca tenían alas: volaban por magia. Las alas se las pusieron los pintores del siglo XIX.
//   Acá las alas son de luz y solo se ven mientras vuelan: paradas o bailando son como las de antes.
// · Viven al pie de un árbol solitario. Cortarlo traía mala suerte de por vida.
// · De noche se juntan a bailar en ronda, y donde bailan sale un círculo de hongos. Al que se metía en la ronda le costaba salir.
// · Se hacen invisibles. Son orgullosas: se ofenden fácil y se acuerdan, para bien y para mal. Al que les deja leche, pan o miel lo ayudan; al otro, lo embrujan.
// · Hacen travesuras: le enredan el pelo al que duerme. Le tienen miedo al hierro. Curan y salvan vidas, cuando quieren.
// Cada una decide sola si baila, si cura, si perdona o si molesta. Come de verdad: néctar de las flores, fruta, bayas y lo que le dejan. La gente: fairy-folk.js.
import { slayer } from './unicorn-curse.js?v=933';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=933';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';
import { burst, floatText } from '../core/fx.js';
import { fed } from './vitals.js';
import { bloomOf } from './insects.js';
import { branchy, perchFit } from './boughs.js';
import { trunkAt } from './monkeys.js';
import { treeAt } from './trees.js';
import { setHerb } from './harvest.js';
import { canHerb } from './no-overlap.js';
import { bless } from './bless.js?v=933';
import { mindOfC, notices, scared, fleeScale } from './critter-mind.js';
import { nameOf } from './family.js';
import { countOf } from '../entities/inventory.js';
import { SPECIES } from '../data/species.js';
import { PLANTS, PLANT_OF } from '../data/harvest.js';
import { ownHours } from '../ai/own-hours.js?v=933';
import { decide } from '../ai/critter-brain.js';
import { findFruit, pickings, biteFruit } from '../ai/forage.js';
import { remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';

const SHROOM = PLANTS[PLANT_OF.shroom].herb, CRUISE = 1.35, WING = 0.12, FLIT = 0.16, VEIL = 260;
const RING = [[0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2]];   // dónde salen los hongos, en orden, alrededor del centro
const LIKED = 0.45, CROSS = -0.35, LUCKY = 2 * DAY, DULL = 2.5 * DAY;      // desde cuándo quiere (o no) a alguien, y cuánto duran la buena y la mala suerte que da
export const GIFT_KEEPS = 2 * DAY;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const tell = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export const fairies = grid => onesOf(grid, 'fairy').filter(c => c.k === 'fairy' && !c.gone);
export const veiled = (o, tick) => (o.hush ?? 0) > tick;                   // invisible: la gente y los animales no la ven (quien juega la ve apenas)
const idxOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const clearAt = (grid, i) => i >= 0 && grid.passable(i % grid.w, (i / grid.w) | 0, false) && !grid.tree[i] && !grid.bush[i] && !grid.built[i] && !grid.blocked?.[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.rocky?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i] && !grid.ore?.[i] && !grid.fire?.[i] && !((grid.lava?.[i] ?? 0) > 0.02);

// ---- a quién quiere y a quién no ---- favor: [persona, cuánto (-1 a 1), persona, cuánto...]
export function favorOf(o, e) { const L = o.favor; if (L) for (let k = 0; k < L.length; k += 2) if (L[k] === e) return L[k + 1]; return 0; }
function favor(o, e, d) {
  const L = (o.favor ??= []), v = clamp(favorOf(o, e) + d, -1, 1); let k = 0; for (; k < L.length; k += 2) if (L[k] === e) break;
  L[k] = e; L[k + 1] = Math.round(v * 100) / 100; if (L.length > 24) L.splice(0, 2); return v;
}
// Le hicieron algo: la orgullosa (valiente) y la nerviosa se ofenden más.
export function offend(grid, o, e, d, why) { const m = mindOfC(o); favor(o, e, -d * (0.6 + 0.5 * m.bold + 0.3 * m.nervous)); tell(grid, `hadaOfende_${why}`); }
// La suerte que da: una bendición o una maldición como las del cielo (bless.js), pero que se gasta sola. Al que ya tiene una marca no se la toca.
function lend(w, grid, e, v, tick) {
  const b = w.get(e, 'Brain'); if (!b || b.luck || bless(w, grid, { e }, v, tick) !== 'ok') return false;
  (grid.fairyLuck ??= []).push([e, v, tick + (v > 0 ? LUCKY : DULL), tick]); return true;
}
export const lentBy = (grid, e) => (grid.fairyLuck ?? []).find(L => L[0] === e) ?? null;

// ---- lugares ----
const perch = (grid, i) => { const [x, y] = trunkAt(grid, i), [z, near] = perchFit(grid, i), s = i % 2 ? 1 : -1; return [x + s * near * 0.55, y, z]; };
const homely = (grid, i) => i != null && i >= 0 && branchy(grid, i) && !grid.fire?.[i];
// Su árbol: el más solo de los que tiene cerca, y si hay un frutal o un cerezo, mejor (el de las leyendas es un espino florido).
function findHome(grid, rng, o) {
  const x = Math.floor(o.x), y = Math.floor(o.y), taken = new Set(fairies(grid).filter(c => c !== o).map(c => c.home)); let best = -1, bs = -1e9;
  for (let r = 14; r <= 56 && best < 0; r *= 2) for (let n = 0; n < 160; n++) {
    const a = Math.round((rng() - 0.5) * 2 * r), b = Math.round((rng() - 0.5) * 2 * r); if (!grid.inside(x + a, y + b)) continue;
    const i = (y + b) * grid.w + x + a; if (!grid.tree[i] || !homely(grid, i) || taken.has(i)) continue;
    let crowd = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if ((u || v) && grid.inside(x + a + u, y + b + v) && grid.tree[i + u + v * grid.w]) crowd++;
    const k = treeAt(grid, i)?.[0], s = (k === 'cherry' || k === 'apple' ? 2 : 0) - crowd * 0.8 - Math.hypot(a, b) * 0.12 + rng(); if (s > bs) { bs = s; best = i; }
  }
  return best;
}
// Un claro para la ronda: cinco casillas de lado con pasto, sin copas que lo tapen.
function glade(grid, x, y) {
  let green = 0; if ((grid.anthills ?? []).some(a => Math.abs(a.x - x) < 5 && Math.abs(a.y - y) < 5)) return -1;
  for (let b = -2; b <= 3; b++) for (let a = -2; a <= 2; a++) { if (b > 2 && Math.abs(a) > 1) continue; const i = idxOf(grid, x + a, y + b); if (i < 0) return -1; if (Math.abs(a) === 2 && Math.abs(b) === 2) continue; if (b > 2) { if (grid.tree[i]) return -1; continue; } if (!clearAt(grid, i) || grid.herb[i] && grid.herb[i] !== SHROOM) return -1; green += grid.grass[i]; }
  return green / 21;
}
const homesBy = (grid, x, y) => { for (let b = -9; b <= 9; b += 2) for (let a = -9; a <= 9; a += 2) { const i = idxOf(grid, x + a, y + b); if (i >= 0 && (grid.built[i] || grid.farm?.[i])) return true; } return false; };   // cerca de las casas no bailan, salvo que no haya otro lado
function findGlade(grid, rng, o) {
  const old = (grid.fairyRings ?? []).filter(r => gap(r, o) < 34 && glade(grid, Math.floor(r.x), Math.floor(r.y)) >= 0).sort((a, b) => gap(a, o) - gap(b, o))[0]; if (old) return old;   // vuelven al mismo
  let best = null, bs = -2;
  for (let n = 0; n < 260; n++) { const R = n < 90 ? 26 : 60, x = Math.floor(o.x + (rng() - 0.5) * R), y = Math.floor(o.y + (rng() - 0.5) * R), g = glade(grid, x, y); if (g < 0.2) continue; const s = g - (homesBy(grid, x, y) ? 0.6 : 0) - Math.hypot(x - o.x, y - o.y) * 0.015; if (s > bs) { bs = s; best = [x, y]; } }
  return best && { x: best[0] + 0.5, y: best[1] + 0.5, id: (grid.fairyRingN = (grid.fairyRingN ?? 0) + 1), d: 0, n: 0, until: 0 };
}
function flowerNear(grid, rng, o, r) {
  const X = Math.floor(o.x), Y = Math.floor(o.y); let best = -1, bs = -1e9;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (!grid.inside(X + a, Y + b)) continue; const i = (Y + b) * grid.w + X + a, k = grid.flower[i]; if (!k || grid.nectar[i] < 12 || bloomOf(grid, k) < 0.15) continue; const s = rng() * 4 - Math.hypot(a, b); if (s > bs) { bs = s; best = i; } }
  return best;
}
export const giftNear = (grid, o, r, tick) => (grid.fairyGifts ?? []).filter(g => g.n > 0 && tick - g.at < GIFT_KEEPS && gap(g, o) < r).sort((a, b) => gap(a, o) - gap(b, o))[0] ?? null;

// ---- moverse ----
const go = (o, x, y, z, next, v = WING) => { o.s = 'fly'; o.tx = x; o.ty = y; o.tz = z; o.next = next; o.v = v; o.t = 1500; return true; };
const land = (o, s, t) => { o.s = s; o.t = t; o.next = null; };
const home = (grid, o, next, v) => { const p = perch(grid, o.home); return go(o, ...p, next, v); };
function flyStep(o, tick) {
  const v = o.v * (o.sk ?? 1), dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), far = Math.min(CRUISE, 0.35 + d * 0.45), want = d < 0.9 ? o.tz : Math.max(o.tz, far), dz = want - o.z;
  o.z = Math.max(0, o.z + clamp(dz, -0.045, 0.045)); if (Math.abs(dx) > 0.05) o.face = dx > 0 ? 1 : -1;
  if (d <= v) { o.x = o.tx; o.y = o.ty; return Math.abs(o.tz - o.z) < 0.03; }
  const sway = d > 1.5 ? Math.sin(tick * 0.16 + o.ph * 3) * 0.55 : 0, k = v * Math.min(1, 0.35 + d * 0.5);   // no va derecho: ondula, como una mariposa
  o.x += (dx / d - dy / d * sway) * k; o.y += (dy / d + dx / d * sway) * k; return false;
}

// ---- qué le dan ganas de hacer ----
const up = (o, env) => ownHours(o, env, 15, 6.5);                         // sale a la tarde, baila de noche y se acuesta al amanecer
const dark = env => env.hour >= 20.5 || env.hour < 4.8;
const ringOf = (grid, id) => (id == null ? null : (grid.fairyRings ?? []).find(r => r.id === id) ?? null);
export const openRing = (grid, p, r, tick) => (grid.fairyRings ?? []).filter(q => q.until > tick && gap(q, p) < r).sort((a, b) => gap(a, p) - gap(b, p))[0] ?? null;
export const dancersAt = (grid, ring) => fairies(grid).filter(c => c.s === 'dance' && c.ringId === ring.id);
const hurtOne = (w, grid, o, r) => {                                       // un herido cerca: gente, animales y los chicos. Al que no quiere, no lo mira
  let best = null, bd = r;
  for (const e of w.query('Health', 'Position', 'Species')) { const H = w.get(e, 'Health'), b = w.get(e, 'Brain'), p = w.get(e, 'Position'); if (!(H.hp > 0) || H.hp > H.max * 0.6 || b?.inside || b?.mad || b?.job?.type === 'Hunt' || w.has(e, 'Carcass') || SPECIES[w.get(e, 'Species').id]?.mutant || favorOf(o, e) < -0.1) continue; const d = gap(p, o); if (d < bd) { bd = d; best = { e, p }; } }
  for (const c of grid.critters) if (c !== o && !c.gone && !c.mad && !c.away && (c.vh ?? 1) < 0.6 && c.vh > 0 && !c.L && Math.abs(c.x - o.x) < bd && gap(c, o) < bd) { bd = gap(c, o); best = { e: c.e, p: c }; }
  return best;
};
const mischief = (o, e) => { const m = mindOfC(o), f = favorOf(o, e); return m.bold * 0.4 + m.curious * 0.35 + m.active * 0.25 - m.social * 0.3 - f * 0.7; };
function sleeper(w, o, r) {                                                // un dormido para molestar: el que le cae peor, primero
  let best = null, bs = 0.35;
  for (const e of w.query('Person', 'Brain', 'Position')) { const b = w.get(e, 'Brain'), p = w.get(e, 'Position'); if (!b.asleep || b.mad || b.fairy?.knot || gap(p, o) > r) continue; const s = mischief(o, e) - gap(p, o) * 0.006; if (s > bs) { bs = s; best = e; } }
  return best;
}
function think(w, grid, rng, o, tick, env) {
  const m = mindOfC(o), awake = up(o, env), night = dark(env), hunger = 1 - (o.vf ?? 1);
  if (env.wet && o.z > 1 && o.s !== 'fly' && hunger < 0.6) { land(o, awake ? 'sit' : 'sleep', 120); return; }   // llueve: espera entre las hojas
  const gift = giftNear(grid, o, 22, tick), ring = openRing(grid, o, 60, tick), pals = night && !env.wet ? fairies(grid).filter(c => c !== o && c.s !== 'sleep' && gap(c, o) < 60 && up(c, env)).length : 0;
  const hurt = tick >= (o.healAt ?? 0) && (o.ve ?? 1) > 0.25 ? hurtOne(w, grid, o, 13) : null, prey = night && tick >= (o.prankAt ?? 0) && !env.wet ? sleeper(w, o, 30) : null;
  const want = decide(o, tick, rng, { can: ['Eat', 'Rest', 'Sleep', 'Explore', 'Groom', 'Social', 'Ring', 'Mend', 'Prank'], night: !awake, food: gift ? 1 : 0.4, alone: pals ? 0.5 : 0,
    extra: { Ring: night && !env.wet && (o.ve ?? 1) > 0.2 && tick >= (o.ringAt ?? 0) ? ring ? 0.8 + m.social * 0.6 : pals ? 0.5 + m.social * 0.5 + m.active * 0.3 : 0 : 0, Mend: hurt ? m.social * 0.9 + m.curious * 0.3 - m.nervous * 0.3 + favorOf(o, hurt.e) : 0, Prank: prey != null ? mischief(o, prey) : 0 },
    scale: { Explore: awake ? 1.3 : 0.2 } });
  if (want === 'Sleep' || want === 'Rest') { if (homely(grid, o.home)) { home(grid, o, want === 'Sleep' ? 'sleep' : 'sit'); return; } land(o, want === 'Sleep' ? 'sleep' : 'sit', 200); return; }
  if (want === 'Mend') { o.who = hurt.e; go(o, hurt.p.x - 0.45, hurt.p.y + 0.02, 0.55, 'mend'); return; }
  if (want === 'Prank') { const p = w.get(prey, 'Position'); o.who = prey; o.prankAt = tick + DAY * (0.6 + rng()); go(o, p.x + 0.35, p.y + 0.02, 0.5, 'tangle'); return; }
  if (want === 'Ring') { joinRing(grid, rng, o, tick, ring); return; }
  if (want === 'Eat') {
    if (gift && favorOf(o, gift.by) > -0.8) { o.giftAt = gift.at; go(o, gift.x + 0.28, gift.y + 0.02, 0, 'gift'); return; }
    const r = Math.round(9 + hunger * 14), f = flowerNear(grid, rng, o, r), b = findFruit(grid, 'fairy', o, o.x, o.y, r, tick);
    if (f >= 0 && (b < 0 || rng() < 0.7)) { o.site = f; go(o, f % grid.w + 0.5 + (rng() < 0.5 ? -0.2 : 0.2), ((f / grid.w) | 0) + 0.62, 0.3, 'sip'); return; }
    if (b >= 0) { o.site = b; const high = pickings(grid, 'fairy', b)?.high; if (high && homely(grid, b)) go(o, ...perch(grid, b), 'bite'); else go(o, b % grid.w + 0.5, ((b / grid.w) | 0) + 1.06, 0.2, 'bite'); return; }
    o.cd = { ...o.cd, Eat: tick + 260 };                                   // por acá no hay nada: a otro lado
  }
  if (want === 'Social' || want === 'Explore' || want === 'Eat') {
    const pal = want === 'Social' ? fairies(grid).filter(c => c !== o && gap(c, o) < 40).sort((a, b) => gap(a, o) - gap(b, o))[0] : null, c = pal ?? (homely(grid, o.home) ? { x: o.home % grid.w, y: (o.home / grid.w) | 0 } : o), r = pal ? 3 : 8 + m.curious * 12 + hunger * 14;
    for (let n = 0; n < 24; n++) { const x = c.x + (rng() - 0.5) * 2 * r, y = c.y + (rng() - 0.5) * 2 * r, i = idxOf(grid, x, y); if (!clearAt(grid, i)) continue; go(o, x, y, 0, 'stand'); return; }
  }
  land(o, o.z > 1 ? 'sit' : o.z > 0.05 ? 'hover' : 'stand', 50 + Math.floor(rng() * 70));
}

// ---- la ronda ----
function joinRing(grid, rng, o, tick, ring) {
  if (!ring) { ring = findGlade(grid, rng, o); if (!ring) { o.ringAt = tick + 700; land(o, 'hover', 30); return; } const L = (grid.fairyRings ??= []); if (!L.includes(ring)) L.push(ring); ring.until = tick + 1300; tell(grid, 'hadaRonda'); }   // la que tuvo la idea: las demás la ven y deciden si van
  o.ringId = ring.id; const a = rng() * 6.283; go(o, ring.x + Math.cos(a) * 1.1, ring.y + Math.sin(a) * 0.8, 0, 'dance');
}
function danceStep(w, grid, o, tick, env) {
  const ring = ringOf(grid, o.ringId); if (!ring || ring.until <= tick || !dark(env) || env.wet || (o.ve ?? 1) < 0.08) { o.ringId = undefined; o.ringAt = tick + 500; land(o, 'stand', 60); return; }
  const L = dancersAt(grid, ring), k = L.indexOf(o), n = Math.max(3, L.length), a = k / n * 6.283 + tick * 0.03, tx = ring.x + Math.cos(a) * 1.15, ty = ring.y + Math.sin(a) * 0.85, d = Math.hypot(tx - o.x, ty - o.y), v = Math.min(d, 0.075);
  if (d > 0.001) { o.x += (tx - o.x) / d * v; o.y += (ty - o.y) / d * v; } o.face = Math.sin(a) > 0 ? -1 : 1; o.z = Math.abs(Math.sin(tick * 0.2 + k * 1.3)) * 0.14;
  if (k) return;                                                          // lo del lugar lo lleva una sola
  if (tick % 60 === 0) floatText(ring.x, ring.y, '♪ hada');
  if (L.length < 3) return;
  if (++ring.d % 130 === 0) {                                              // bailan tres o más: el pasto reverdece y, cada tanto, sale un hongo
    for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) { const i = idxOf(grid, ring.x + c, ring.y + b); if (i >= 0 && grid.grass[i] > 0) grid.grass[i] = Math.min(1, grid.grass[i] + 0.12); }
    const at = RING.map(([x, y]) => idxOf(grid, ring.x + x, ring.y + y)).filter(i => i >= 0 && !grid.herb[i] && canHerb(grid, i, SHROOM))[0];
    if (at != null) { setHerb(grid, at, SHROOM); grid.fruit[at] = 1; burst(at % grid.w + 0.5, ((at / grid.w) | 0) + 0.6, 'grace'); ring.n++; tell(grid, 'hadaHongo'); if (ring.n === 8) { tell(grid, 'hadaAnillo'); env.news?.('Donde bailan las hadas salió un círculo de hongos'); } }
  }
}

// ---- cada paso ----
export function fairyStep(w, grid, rng, o, tick, env) {
  if (!homely(grid, o.home) && (o.home >= 0 || tick % 200 === o.e % 200)) lostTree(w, grid, rng, o, tick);
  if (o.s === 'fly') {
    if (o.next === 'mend' || o.next === 'tangle') { const p = spotOf(w, o.who); if (!p) { land(o, 'hover', 10); return; } o.tx = p.x + (o.next === 'mend' ? -0.45 : 0.35); o.ty = p.y + 0.02; }
    if (flyStep(o, tick)) { const s = o.next ?? 'stand'; land(o, s, { sleep: 400, sit: 150, stand: 90, sip: 45, bite: 60, gift: 110, mend: 90, tangle: 130, dance: 0 }[s] ?? 60); if (s === 'mend' || s === 'tangle') o.face = s === 'mend' ? 1 : -1; } else if (--o.t <= 0) land(o, 'hover', 10);
    return;
  }
  switch (o.s) {
    case 'dance': danceStep(w, grid, o, tick, env); return;
    case 'sleep': if (--o.t <= 0) { o.t = 200; if (up(o, env) && (o.vs ?? 1) > 0.7 || (o.vf ?? 1) < 0.2) think(w, grid, rng, o, tick, env); } return;
    case 'mend': {
      const p = spotOf(w, o.who), H = p && w.get(o.who, 'Health'); if (!H || !(H.hp > 0) || Math.hypot(p.x - o.x, p.y - o.y) > 1.6) { o.who = null; land(o, 'hover', 20); return; }
      if (o.t % 24 === 0) burst(p.x, p.y - (p.z ?? 0) - 0.35, 'grace'); if (--o.t > 0) return;
      H.hp = Math.min(H.max, H.hp + H.max * 0.35); o.healAt = tick + DAY * (0.4 + 0.5 * rng()); o.ve = Math.max(0, (o.ve ?? 1) - 0.15); tell(grid, 'hadaCura'); const b = w.get(o.who, 'Brain');
      if (w.has(o.who, 'Person') && b) { b.fairy = { ...b.fairy, st: 'healed', at: tick, x: o.x, y: o.y, believe: true, n: b.fairy?.n ?? 0, giftAt: tick + DAY * 0.1 }; (w.get(o.who, 'Mood') ?? {}).stress *= 0.6; env.news?.(`Un hada le curó las heridas a ${nameOf(w, o.who)}`); }
      o.who = null; land(o, 'hover', 30); return;
    }
    case 'tangle': {
      const b = w.get(o.who, 'Brain'); if (!b?.asleep) { o.who = null; o.hush = tick + VEIL; land(o, 'hover', 10); return; }
      if (--o.t > 0) return;
      const cross = favorOf(o, o.who) < CROSS; b.fairy = { ...b.fairy, knot: cross ? 2 : 1, n: b.fairy?.n ?? 0, at: b.fairy?.at ?? tick, x: b.fairy?.x ?? o.x, y: b.fairy?.y ?? o.y }; tell(grid, 'hadaEnreda');
      if (cross && lend(w, grid, o.who, -1, tick)) { favor(o, o.who, 0.4); tell(grid, 'hadaEmbruja'); env.news?.(`Un hada ofendida le echó mala suerte a ${nameOf(w, o.who)}`); }   // con eso queda a mano
      o.who = null; land(o, 'hover', 20); return;
    }
    case 'sip': {
      const i = o.site; if (--o.t > 0) return; const got = grid.flower[i] ? Math.min(grid.nectar[i], 25) : 0; if (got > 0) { grid.nectar[i] -= got; fed(o, got / 25 * 0.09); ate(o, 'néctar', true, 0.2); remember(o, 'food', o.x, o.y, tick, 0.4); } break;
    }
    case 'bite': { if (--o.t > 0) return; const k = biteFruit(grid, 'fairy', o.site); if (k) { fed(o, k); ate(o, 'frutos', true, 0.3); } break; }
    case 'gift': {
      const g = (grid.fairyGifts ?? []).find(q => q.at === o.giftAt && gap(q, o) < 0.7); if (!g || !(g.n > 0)) break; if (--o.t > 0) return;
      g.n--; g.by2 = o.e; fed(o, 0.3); ate(o, 'ofrendas', true, 0.6); const v = favor(o, g.by, 0.35 + 0.35 * mindOfC(o).social); tell(grid, 'hadaAcepta'); remember(o, 'food', g.x, g.y, tick, 1);
      if (v > LIKED && w.has(g.by, 'Person') && lend(w, grid, g.by, 1, tick)) { favor(o, g.by, -0.3); tell(grid, 'hadaPremia'); env.news?.(`Las hadas le dieron buena suerte a ${nameOf(w, g.by)}, que les dejó de comer`); }
      break;
    }
    case 'sit': case 'stand': case 'hover': if (--o.t > 0) return; break;
    default: land(o, 'hover', 20); return;
  }
  think(w, grid, rng, o, tick, env);
}
const spotOf = (w, e) => (e == null || !w.has(e, 'Health') || w.get(e, 'Mover')?.aloft ? null : w.get(e, 'Critter') ?? w.get(e, 'Position') ?? null);
// Se quedó sin árbol. Si hay alguien con el hacha al lado, sabe quién fue.
function lostTree(w, grid, rng, o, tick) {
  if (o.home >= 0) {
    const x = o.home % grid.w + 0.5, y = ((o.home / grid.w) | 0) + 0.5; for (const e of w.query('Person', 'Brain', 'Position')) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - x, p.y - y) > 2.6 || w.get(e, 'Brain').job?.type !== 'Chop') continue; offend(grid, o, e, 0.8, 'arbol'); o.lostBy = e; break; }
    if (o.z > 0.3 && Math.hypot(o.x - x, o.y - y) < 2) land(o, 'hover', 20);
  }
  o.home = findHome(grid, rng, o); if (o.home < 0) o.home = -1;
}
// Cada 10 pasos: quién se le acerca. De lejos, se hace invisible; si igual lo tiene encima, se va volando.
export function fairyReact(w, grid, rng, list, tick, env, closest) {
  for (const o of fairies(grid)) {
    if (o.aloft || o.s === 'mend' || o.s === 'tangle' || o.s === 'fly' && o.v > WING) continue; const aid = o.s === 'fly' && (o.next === 'mend' || o.next === 'tangle');   // al que va a curar no le tiene miedo
    const m = mindOfC(o), t = closest(o.x, o.y, 4.2 * fleeScale(o, tick), q => q.kind !== 'boat' && q.kind !== 'graze' && (q.kind === 'person' ? !(aid && q.e === o.who) && feared(w, o, q.e, m) : o.z < 1), o); if (!t || o.s === 'sleep' && t.d > 1.4) continue;
    const iron = t.o.kind === 'person' && armed(w, t.o.e), near = t.d / (iron ? 1.6 : 1); if (near > (o.s === 'dance' ? 2.9 : 3.4) || !notices(w, o, t.o, t.d, false)) continue;
    o.look = { x: t.o.x, y: t.o.y, until: tick + 60 }; if (!veiled(o, tick)) { tell(grid, 'hadaSeEsconde'); burst(o.x, o.y - o.z - 0.2, 'grace'); } o.hush = tick + VEIL;
    if (near < (o.s === 'dance' ? 0.7 : 1.5) && o.z < 1.2 || iron && near < 2.2) { if (iron) { scared(o, t.o.x, t.o.y, tick, 'human', 0.4); tell(grid, 'hadaHierro'); } flit(grid, rng, o, t.o, tick); }
  }
}
const IRON = ['axe', 'pick', 'ihoe', 'saxe', 'spick'], armed = (w, e) => w.has(e, 'Soldier') || ((I => I && (countOf(I, 'axe') || countOf(I, 'pick') || countOf(I, 'ihoe')))(w.get(e, 'Inventory')) ?? 0) > 0;
const feared = (w, o, e, m) => { const f = favorOf(o, e); if (w.get(e, 'Brain')?.asleep) return false; if (slayer(w, e)) return true; return w.get(e, 'Brain')?.job?.type === 'RingDance' ? f < CROSS : f < 0.25 + 0.4 * m.nervous - 0.3 * m.curious; };   // a la que le dejaron de comer varias veces ya no se le esconde
function flit(grid, rng, o, from, tick) {
  const a0 = Math.atan2(o.y - from.y, o.x - from.x); if (o.next === 'mend') o.healAt = Math.max(o.healAt ?? 0, tick + 500); o.who = null; o.ringId = undefined;
  for (let n = 0; n < 14; n++) { const a = a0 + (rng() - 0.5) * 2, r = 5 + rng() * 5, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r, i = idxOf(grid, x, y); if (clearAt(grid, i)) { go(o, x, y, 0, 'stand', FLIT); return; } }
  if (homely(grid, o.home)) home(grid, o, 'sit', FLIT);
}
// Le pegaron, o algo la asustó de golpe (critters.js, escaped).
export function fairyScare(grid, rng, o, from, tick) { o.hush = tick + VEIL * 2; flit(grid, rng, o, from, tick); }
// Una vez cada tanto: lo que se echa a perder, la suerte que se termina, las rondas que nadie usa.
export function fairyTick(w, grid, tick) {
  const L = grid.fairyLuck;
  if (L?.length) grid.fairyLuck = L.filter(([e, v, until, at]) => { const b = w.get(e, 'Brain'); if (!b || b.luck !== v || b.luckAt !== at) return false; if (tick < until) return true; b.luck = 0; b.luckHp = b.luckAt = null; return false; });   // si en el medio la marcó quien juega, ya no es de ellas
  if (grid.fairyGifts?.length) grid.fairyGifts = grid.fairyGifts.filter(g => tick - g.at < GIFT_KEEPS && (g.n > 0 || tick - g.at < DAY));
  if (grid.fairyRings?.length) grid.fairyRings = grid.fairyRings.filter(r => tick - r.until < 3 * DAY || r.n > 0 && RING.some(([x, y]) => grid.herb?.[idxOf(grid, r.x + x, r.y + y)] === SHROOM));
}

// ---- soltarla y guardarla ----
export function releaseFairy(grid, x, y, rng, tick, swam = '') {
  const all = fairies(grid), few = k => [0, 1, 2, 3, 4].sort((a, b) => all.filter(c => c[k] === a).length - all.filter(c => c[k] === b).length || rng() - 0.5)[0], sex = rng() < 0.7 ? 'F' : 'M';
  const o = being({ k: 'fairy', sex, x: x + 0.5, y: y + 0.6, z: 0.9, s: 'hover', t: 40, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sz: 0.9 + rng() * 0.2, tint: few('tint'), coat: few('coat'), home: -1, vf: 0.7, born: tick - Math.floor((30 + rng() * 170) * YEAR) });
  o.home = findHome(grid, rng, o); grid.critters.push(o); burst(o.x, o.y - o.z, 'grace');
  return `${sex === 'F' ? 'Un hada' : 'Un hada varón'}: ${o.home >= 0 ? 'ya eligió su árbol. De día duerme ahí; de noche, si hay otras, bailan en ronda' : 'no encuentra un árbol donde vivir. Va a seguir buscando'}${all.length < 2 ? '. Con tres o más, donde bailan salen hongos' : ''}`;
}
export function restFairy(c, o) { for (const k of ['who', 'next', 'site', 'giftAt', 'cd']) delete o[k]; if (!['sleep', 'sit', 'stand'].includes(c.s)) { o.s = 'hover'; o.t = 20; } }

// ---- la ficha ----
export function fairyDoing(o) {
  const f = o.sex === 'F', a = f ? 'a' : 'o', P = { mend: 'yendo a ayudar a alguien que está herido', tangle: 'yendo a hacerle una travesura a uno que duerme', dance: 'yendo a la ronda', gift: 'yendo a ver qué le dejaron', sip: 'volando hacia una flor', bite: 'yendo a buscar fruta', sleep: 'volviendo a su árbol a dormir', sit: 'volviendo a su árbol' };
  const s = o.s === 'fly' ? (o.v > WING ? '¡escapando!' : P[o.next] ?? 'volando de acá para allá') : { sleep: `dormid${a} en su árbol`, sit: `sentad${a} en una rama, mirando`, stand: 'parada en el pasto', hover: 'en el aire, mirando alrededor', dance: 'bailando en ronda', sip: 'tomando el néctar de una flor', bite: 'comiendo fruta', gift: 'comiendo lo que le dejaron', mend: 'curando a un herido', tangle: 'enredándole el pelo a uno que duerme' }[o.s] ?? 'pensando';
  return f ? s : s.replace('parada', 'parado');   // que esté invisible es un estado, no lo que hace: va arriba, con su dibujo (stateTags, main.js)
}
export function fairyInfo(grid, o) {
  const w = grid._w, L = o.favor ?? [], who = ok => { const N = []; for (let k = 0; k < L.length; k += 2) if (ok(L[k + 1]) && w?.has(L[k], 'Person')) N.push(nameOf(w, L[k])); return N.slice(0, 2).join(' y '); }, good = who(v => v > 0.3), bad = who(v => v < CROSS);
  return `<strong>Hada</strong>${fairyDoing(o)}${o.home >= 0 ? '' : ' · Sin árbol donde vivir'}${good ? ` · Quiere a ${good}` : ''}${bad ? ` · Está ofendida con ${bad}` : ''} · Vive en un árbol y duerme de día. De noche baila con las otras, y donde bailan sale un círculo de hongos. Se hace invisible si alguien se acerca. Al que le deja leche, pan o miel le trae suerte; al que le corta el árbol, lo contrario. Las alas son de luz: solo se le ven cuando vuela`.replace('ofendida', o.sex === 'F' ? 'ofendida' : 'ofendido');
}
export function fairyThought(o, tick = 0) {
  if (o.s === 'fly' && o.v > WING) return '¡Hierro! ¡Lejos, lejos!'.replace('¡Hierro! ', o.scareK ? '¡Hierro! ' : '¡Me vio! ');
  if (o.s === 'sleep') return '';
  if (veiled(o, tick)) return 'Si no me muevo, mira a través de mí.';
  if (o.s === 'dance') return 'Una vuelta más. Hasta que cante el gallo.';
  if (o.s === 'tangle' || o.next === 'tangle') return 'Un nudo acá, otro acá… mañana que se peine.';
  if (o.s === 'mend' || o.next === 'mend') return 'Quieto. Esto no duele.';
  if (o.s === 'gift' || o.next === 'gift') return 'Alguien se acordó de mí. Yo también me voy a acordar.';
  if (o.s === 'sip') return 'Esta flor la guardé para hoy.';
  if (o.home < 0) return 'No tengo árbol. Un hada sin árbol no es de ningún lado.';
  if (o.lostBy != null && hash(o.e, Math.floor(tick / 600), 7) < 0.4) return 'Cortó mi árbol. Eso no se olvida.';
  return ['¿Quién anda ahí abajo?', 'Huele a pan. Viene de las casas.', 'Hoy hay luna para bailar.', 'La gente mira, pero no ve.'][Math.floor(hash(o.e, Math.floor(tick / 400), 9) * 4)];
}
