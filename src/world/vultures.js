// Buitres: los carroñeros de la isla. Viven en colonia en los riscos de la montaña; de día planean muy alto en círculos
// lentos buscando cadáveres (o siguen a otro buitre que bajó) y se los comen hasta dejar los huesos, así no se pudren
// ni se llenan de moscas. Si otro más fuerte está comiendo, esperan a un costado (ai/spoils.js). Al atardecer vuelven al
// risco. Crían un solo pichón por año y pueden pasar varios días sin comer, pero sin cadáveres se mueren de hambre.
import { onesOf } from './kinds.js';
import { mouthTo, meatAt, toNest, bringStep, cruise } from './bite.js';
import { B } from './biomes.js';
import { fed } from './vitals.js';
import { clamp, fly3 } from './critters.js';
import { hasNestlings } from './critter-life.js';
import { raptorLifeStep, sitDown } from './raptors.js';
import { vultureWant, vultureFlies, stays, clutchOf, learnRate } from '../ai/raptor-mind.js';
import { learnSpot, bestSpot } from '../ai/spots.js';
import { dozing } from './critter-mind.js';
import { seenFromSky } from '../ai/larder.js';
import { crowdedBy } from '../ai/spoils.js';
import { newHomeFlight } from '../ai/moving.js';
import { canReach, carried, deepAt, dryBy, grabStart, haulStep, toFetch, wetAt } from './bird-haul.js';

// Un risco para anidar: montaña (o colinas, si no hay), sin árboles ni lava ni casas cerca.
export function cliffHome(grid, rng, near = null) {
  for (let k = 0; k < 220; k++) {
    const x = near && k < 120 ? Math.floor(near[0] + (rng() - 0.5) * 30) : Math.floor(rng() * grid.w);
    const y = near && k < 120 ? Math.floor(near[1] + (rng() - 0.5) * 30) : 3 + Math.floor(rng() * (grid.h - 3));
    if (!grid.inside(x, y)) continue;
    const i = y * grid.w + x, bio = grid.map.bio[i];
    if (bio !== B.mountain) continue;                                    // un risco de verdad: roca pelada, sin árboles alrededor
    if (grid.tree[i] || grid.built[i] || (grid.lava?.[i] ?? 0) > 0.02 || grid.cone?.[i]) continue;
    let rock = 0, wood = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * grid.w + x + dx; if (!grid.inside(x + dx, y + dy)) continue; if (grid.map.bio[j] === B.mountain) rock++; if (grid.tree[j]) wood = true; }
    if (rock < 6 || wood) continue;
    let built = false;
    for (let dy = -5; dy <= 5 && !built; dy++) for (let dx = -5; dx <= 5; dx++) if (grid.inside(x + dx, y + dy) && grid.built[(y + dy) * grid.w + x + dx]) { built = true; break; }
    if (!built && !oreBy(grid, i)) return i;
  }
  if (near) {                                                           // lo soltó el jugador y al azar no salió ninguno: la roca pelada más cercana de todo el mapa
    let best = -1, bd = Infinity;
    for (let i = 0; i < grid.w * grid.h; i++) {
      if (grid.map.bio[i] !== B.mountain || grid.tree[i] || grid.built[i] || (grid.lava?.[i] ?? 0) > 0.02 || grid.cone?.[i]) continue;
      const d = Math.hypot(i % grid.w - near[0], ((i / grid.w) | 0) - near[1]) + (oreBy(grid, i) ? 40 : 0); if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  return -1;
}
const goodCliff = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; let rock = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * grid.w + x + dx; if (!grid.inside(x + dx, y + dy)) continue; if (grid.tree[j]) return false; if (grid.map.bio[j] === B.mountain) rock++; } return rock >= 6; };
// Que el nido no quede apoyado contra una piedra o una veta: si hay una pegada, el risco limpio más cercano (el mismo para toda la familia).
const oreBy = (grid, i) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.ore?.[i + dy * grid.w + dx]) return true; return false; };
function clearCliff(grid, i) {
  if (!oreBy(grid, i)) return i;
  let best = i, bd = 1e9;
  for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
    const x = i % grid.w + dx, y = ((i / grid.w) | 0) + dy, j = y * grid.w + x, d = Math.hypot(dx, dy);
    if (d < bd && y > 2 && grid.inside(x, y) && grid.map.bio[j] === B.mountain && !grid.cone?.[j] && !((grid.lava?.[j] ?? 0) > 0.02) && !oreBy(grid, j) && goodCliff(grid, j)) { bd = d; best = j; }
  }
  return best;
}
// Dónde se posa en su risco (la pareja, uno al lado del otro).
export const cliffPerch = (grid, i, alt = false) => [i % grid.w + 0.5 + (alt ? 0.34 : -0.3), ((i / grid.w) | 0) + 0.72, 0.32];

export function vultureStep(grid, rng, o, tick, env) {
  const w = env.w;
  if ((tick + (o.e ?? 0)) % 20 === 0) { const n = raptorLifeStep(grid, rng, o, tick, env, 20); if (n) env.news?.(n); }   // pareja, huevos e hijos (raptors.js)
  if (tick % 600 === 0 && o.home != null) { const h = clearCliff(grid, o.home); if (h !== o.home) { o.home = h; if (o.s === 'nest') { o.s = 'home'; [o.tx, o.ty, o.tz] = cliffPerch(grid, h, o.sex === 'F'); } } }
  if (o.young && o.nest) { [o.x, o.y, o.z] = cliffPerch(grid, o.home); o.x += 0.32; o.s = 'nest'; return; }   // el pichón no sale del medio del nido
  if (grid.map.bio[o.home] !== B.mountain || grid.tree[o.home] || grid.cone?.[o.home] || (grid.lava?.[o.home] ?? 0) > 0.02 || (tick % 600 === 0 && !goodCliff(grid, o.home))) {   // la lava tapó el risco (o no era un risco de verdad)
    const h = cliffHome(grid, rng, [o.home % grid.w, (o.home / grid.w) | 0]);
    if (h < 0) { o.gone = true; return; }
    o.home = h;
  }
  if (bringStep(grid, o, cliffPerch(grid, o.home), fly3, fed, 0.12, true)) return;   // con el buche lleno, al nido
  if (tick % 100 === 23 && !o.young && !clutchOf(o) && !hasNestlings(grid, o)) newHomeFlight(grid, rng, o, tick, (x, y) => cliffHome(grid, rng, [x, y]), 45, 'buitreSeMuda');   // muchos días sin carroña: a otro risco (ai/moving.js)
  const got = haulStep(grid, w, o, tick, fly3, 0.1);                     // sacando del agua lo que encontró (bird-haul.js)
  if (got === 'run') return;
  if (got) o.s = got === 'there' ? 'eat' : 'climb';
  const day = vultureFlies(o, env);
  o.sun = o.s === 'nest' && !o.sit && !env.wet && env.hour >= 7 && env.hour < 9.6 && o.z < 0.5;   // al sol de la mañana, con las alas abiertas
  if (o.s === 'nest') {
    if (o.sun && env.hour < 8.9) { if (tick % 40 === 0 && o.vt?.stress) o.vt.stress = Math.max(0, o.vt.stress - 0.01); return; }
    if (--o.t > 0 || (dozing(o) && (o.vf ?? 1) > 0.25 && !clutchOf(o)?.eggs.cool)) return;
    vultureAct(grid, rng, o, tick, env);
    return;
  }
  if (!day && o.s !== 'home' && !(o.s === 'eat' && env.hour < 19.5 && !env.wet)) { o.s = 'home'; [o.tx, o.ty, o.tz] = cliffPerch(grid, o.home, o.sex === 'F'); o.carc = null; }   // (el que está comiendo termina)
  switch (o.s) {
    case 'home': if (cruise(o, o.tx, o.ty, o.tz, 0.09, fly3)) { o.s = 'nest'; o.t = 1; o.sat = tick; o.face = o.sex === 'F' ? -1 : 1; } return;
    case 'climb': if (fly3(o, o.x, o.y, 4.6, 0.05)) { o.s = 'soar'; o.cx = o.x; o.cy = o.y; o.t = 100; } return;
    case 'down': {
      const c = carcassOf(w, o.carc);
      if (!c) { o.s = 'climb'; o.carc = null; return; }
      const f = meatAt(w, o.carc);
      if (carried(grid, c.car)) { fly3(o, f.x + o.side * 1.5, f.y, 2, 0.1); return; }   // otro lo va llevando a la orilla: lo sigue desde arriba
      if (!canReach(grid, w, 'vulture', o.carc)) { o.s = 'climb'; o.carc = null; return; }
      if (wetAt(grid, f.x, f.y)) {                                       // está en el agua: no se posa ahí
        if (crowdedBy(w, o, o.carc)) { o.s = 'wait'; return; }
        if (toFetch(grid, w, 'vulture', o.carc)) { grabStart(o, o.carc); return; }
        if (deepAt(grid, f.x + o.side * 0.9, f.y)) o.side = -o.side;     // lo grande, en el agua baja: del lado de la orilla
      }
      if (fly3(o, f.x + o.side * 0.9, f.y + 0.05, 0, 0.1)) { o.s = 'eat'; o.face = c.x >= o.x ? 1 : -1; }
      return;
    }
    case 'eat': case 'wait': {
      const c = carcassOf(w, o.carc);
      if (!c || c.car.meat <= 0.3 || !seenFromSky(c.car)) { if (!o.ate) learnRate(o, false); o.carc = null; if (!toNest(grid, o, 'climb')) o.s = 'climb'; return; }   // (la taparon: no llegan a la carne)
      const f = meatAt(w, o.carc);
      if (carried(grid, c.car)) { o.s = 'down'; return; }
      if (o.s === 'eat' && wetAt(grid, f.x, f.y)) {
        if (toFetch(grid, w, 'vulture', o.carc)) { grabStart(o, o.carc); return; }
        if (!canReach(grid, w, 'vulture', o.carc)) { o.carc = null; o.s = 'climb'; return; }
      }
      if (o.s === 'eat' && !mouthTo(o, f, 0.03, (x, y) => !deepAt(grid, x, y))) return;                  // se acerca a los saltitos hasta tener la carne en el pico
      if (o.s === 'wait') {                                               // cada uno en su lugar de la ronda, a los saltitos
        const far = Math.hypot(o.x - c.x, o.y - c.y), u = o.ph % 1, wx = c.x + (o.side || 1) * (2.3 + u * 0.8), wy = c.y + 0.35 + (o.ph * 7 % 1 - 0.5) * 2;
        if (o.shore || wetAt(grid, o.x, o.y) || wetAt(grid, wx, wy)) {   // su lugar cae en el agua: espera parado en la orilla
          if (o.shore?.e !== o.carc || Math.hypot(o.shore.cx - c.x, o.shore.cy - c.y) > 1.5) { const at = dryBy(grid, c.x, c.y, 9, 0.2 + u); o.shore = at ? { e: o.carc, at, cx: c.x, cy: c.y } : null; }
          if (!o.shore) { o.carc = null; o.s = 'climb'; return; }
          const [sx, sy] = o.shore.at, d = Math.hypot(sx - o.x, sy - o.y);
          if (d > 0.05) { fly3(o, sx, sy, d > 0.6 ? 0.6 : 0, d > 0.6 ? 0.08 : 0.05); return; }
        } else if (o.hop || far < 2 || far > 3.6) { o.hop = !fly3(o, c.x + (o.side || 1) * (2.3 + u * 0.8), c.y + 0.35 + (o.ph * 7 % 1 - 0.5) * 2, 0, 0.05); return; }
        o.face = c.x >= o.x ? 1 : -1;
      }
      if (tick % 20) return;
      if (crowdedBy(w, o, o.carc)) {                                     // otro más fuerte comiendo (un lobo, un oso, un jaguar, un cocodrilo...): esperan a un costado
        if (o.s === 'eat') { o.s = 'wait'; o.side = o.x < c.x ? -1 : 1; }
        return;
      }
      if (o.s === 'wait') { o.shore = null; o.s = wetAt(grid, f.x, f.y) || Math.hypot(f.x - o.x, f.y - o.y) > 4 ? 'down' : 'eat'; return; }
      if (!o.ate) { o.ate = 1; learnRate(o, true); learnSpot(o, c.x, c.y, 0.15, tick); }   // recién cuando come aprende que ahí le fue bien
      c.car.meat = Math.max(0, c.car.meat - 0.25); fed(o, 0.07); if (hasNestlings(grid, o)) o.kidMeal = Math.min(0.8, (o.kidMeal ?? 0) + 0.05);
      if ((o.vf ?? 0) >= 0.97) { o.carc = null; if (!toNest(grid, o, 'climb')) o.s = 'climb'; }
      return;
    }
  }
  // planeando: círculos grandes y lentos, muy alto, que se corren de a poco
  o.a = (o.a ?? 0) + 0.008;
  o.cx = clamp((o.cx ?? o.x) + Math.cos(o.a * 0.11) * 0.012, 4, grid.w - 4); o.cy = clamp((o.cy ?? o.y) + Math.sin(o.a * 0.09) * 0.01, 4, grid.h - 4);
  fly3(o, o.cx + Math.cos(o.a) * 7, o.cy + Math.sin(o.a) * 5, 4.6, 0.06);
  o.face = Math.cos(o.a + 1.57) > 0 ? 1 : -1;
  if (--o.t <= 0) vultureAct(grid, rng, o, tick, env);
}
// Piensa qué quiere y lo hace.
function vultureAct(grid, rng, o, tick, env) {
  const up = o.s === 'nest', vf = o.vf ?? 0.5, w = env.w; o.t = up ? 60 + Math.floor(rng() * 90) : 90 + Math.floor(rng() * 60);
  if (up) o.sat ??= tick;
  const c = vultureFlies(o, env) && (vf < 0.95 || o.kidsHungry) ? findCarcass(w, grid, o) : null, want = vultureWant(grid, rng, o, env, c != null, tick);
  if (want !== 'Brood' && o.sit) o.sit = undefined;
  if (want === 'Hunt' && c != null) { o.ate = 0; o.rich = undefined; o.sat = undefined; o.carc = c; o.s = up ? 'climb' : 'down'; o.side = rng() < 0.5 ? -1 : 1; o.t = 1; return; }
  if (stays(want)) { if (!up) { o.s = 'home'; [o.tx, o.ty, o.tz] = cliffPerch(grid, o.home, o.sex === 'F'); } else if (want === 'Brood') sitDown(grid, o); else [o.x, o.y, o.z] = cliffPerch(grid, o.home, o.sex === 'F'); return; }
  if (up) { o.s = 'climb'; return; }
  o.sat = undefined;
  const hx = o.home % grid.w, hy = (o.home / grid.w) | 0; o.rich = undefined;
  if (vf < 0.7 || o.kidsHungry) {                                          // con hambre y nada a la vista: donde alguna vez encontró, o para el rumbo que traía
    if (rng() < 0.3) learnRate(o, false); learnSpot(o, o.cx, o.cy, -0.03, tick);
    const s = bestSpot(o, tick); if (s && Math.hypot(s[0] - hx, s[1] - hy) < 90) { o.rich = 1; o.cx += (s[0] - o.cx) * 0.5; o.cy += (s[1] - o.cy) * 0.5; return; }
  }
  if (vf < 0.7 || o.young || want === 'Court') {
    o.beat ??= rng() * 6.283;
    for (let k = 0; k < 6; k++) {
      const x = o.cx + Math.cos(o.beat) * 10, y = o.cy + Math.sin(o.beat) * 10;
      if (x > 4 && y > 4 && x < grid.w - 4 && y < grid.h - 4 && Math.hypot(x - hx, y - hy) < 70) { o.cx = x; o.cy = y; return; }
      o.beat = (o.beat + 1 + rng()) % 6.283;
    }
  }
  if (Math.hypot(o.cx - hx, o.cy - hy) > 50) { o.cx += (hx - o.cx) * 0.2; o.cy += (hy - o.cy) * 0.2; }   // no se aleja demasiado de su risco
}
function carcassOf(w, e) {
  if (e == null || !w?.has(e, 'Carcass')) return null;
  const p = w.get(e, 'Position');
  return { x: p.x, y: p.y, car: w.get(e, 'Carcass') };
}
// El cadáver más cercano con carne (desde arriba ven muy lejos), o el de otro buitre que está bajando a comer.
function findCarcass(w, grid, o) {
  if (!w) return null;
  let best = null, bs = Infinity;                                      // desde tan alto ven muy lejos
  for (const e of w.query('Carcass', 'Position')) {
    const meat = w.get(e, 'Carcass').meat;
    if (meat < 1.5 || !seenFromSky(w.get(e, 'Carcass')) || !canReach(grid, w, 'vulture', e)) continue;   // tapada con tierra o ramas: desde arriba no la ven (ai/larder.js)
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y), big = Math.sqrt(Math.min(meat, 400) / 8);   // un animal grande (una ballena) se ve y se huele de mucho más lejos
    if (d > 90 * Math.max(1, big * 0.35)) continue;
    const s = d / Math.max(1, big);                                    // y vale el viaje: va al grande aunque haya uno chico más cerca
    if (s < bs) { bs = s; best = e; }
  }
  if (best != null) return best;
  for (const v of onesOf(grid, 'vulture')) if (v.k === 'vulture' && v !== o && (v.s === 'eat' || v.s === 'down' || v.s === 'wait' || v.s === 'haul') && v.carc != null && Math.hypot(v.x - o.x, v.y - o.y) < 70) return v.carc;
  for (const v of onesOf(grid, 'eagle')) if (v.k === 'eagle' && !v.gone && v.s === 'eat' && v.meal != null && (w.get(v.meal, 'Carcass')?.meat ?? 0) > 1.5 && Math.hypot(v.x - o.x, v.y - o.y) < 70) return v.meal;   // también miran a las águilas: donde una bajó a comer, hay carne
  return null;
}
export const VULTURE_DOING = {
  nest: 'posado en su risco', soar: 'planeando muy alto en círculos, buscando cadáveres', climb: 'subiendo en círculos', home: 'volviendo al risco',
  down: '¡bajando a un cadáver!', grab: 'bajando a sacar del agua lo que flota', haul: 'llevando en el pico, hasta la orilla, lo que sacó del agua', eat: 'comiendo carroña', wait: 'esperando a un costado que el más fuerte termine de comer',
};
