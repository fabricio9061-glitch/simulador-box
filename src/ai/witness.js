// El que ve cómo atacan a alguien, y el que recibe el golpe: qué hace cada uno.
//
// Nadie recibe la orden de defender ni de correr. Cada uno compara lo mismo que siempre (ai/temper.js):
//   · Enojo: cuánto le importa el atacado (su cría, su pareja, su madre, uno de su grupo, nadie), lo valiente y lo sociable que es.
//   · Miedo: lo fuerte que ve al agresor comparado con él y con los suyos que tiene al lado, lo que aprendió y lo herido que está.
// Si puede más el enojo, se le va encima; si puede más el miedo, escapa; si ninguno alcanza, se planta y mira. Por eso una elefanta frena a un
// macho fuera de sí por su cría, dos se le tiran encima entre las dos y una oveja sale corriendo. Y todos se acuerdan: le toman miedo a esa clase de animal.
//
// saw() lo llama cada golpe que pega un animal (strike, en ai/temper.js). Vale para cualquier agresor: uno fuera de sí, un zombie, un jabalí enojado.
// madWatch() es para antes del golpe: el que ve venir a uno fuera de sí. Los grandes ya se cuidan solos de otro grande (ai/senses.js); esto suma a
// los chicos, y a los grandes frente a un chico fuera de sí (un jaguar, un cocodrilo).
// bolt() y runStep(): la corrida de los que no tenían ninguna forma de escapar (el oso polar, el jaguar, el oso hormiguero, el cocodrilo en tierra, la garza).
import { spoilEase } from './at-ease.js';
import { anyMad, calmOf, hooks, madOf } from '../world/mad.js';
import { GO, move, within } from '../world/frenzy.js';
import { hasMind, dozing, fleeScale, notices } from '../world/critter-mind.js';
import { fleeDistance, mindOf, perceives, remember } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { fearOf, learnFear } from './learning.js';
import { kindred } from '../data/cerdoli.js';
import { DEFENSE } from './fight.js';
import { SPECIES } from '../data/species.js';
import { aliveX, at, cares, dreads, idOf, keyOf, provoke, standsUp, youngX } from './temper.js';
import { count } from './ethology.js';
import { careFor } from './stand.js';
import { stake, resents, paid, mourn } from './kith.js';

const isE = x => typeof x === 'number', holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const FAR = 10;                                                           // hasta dónde se entera uno de una pelea
// Cuánto le importa el atacado, de 0 a 1, y si es su cría.
export function tieOf(w, o, v) {
  const kid = isE(o) === isE(v) ? cares(w, o, v) : 0; if (kid) return [kid, true, false];
  const [own, debt] = stake(w, o, v), kin = tieKin(w, o, v);              // su amigo, o uno que le hizo un favor, sea de la especie que sea (ai/kith.js)
  return own > kin ? [own, false, debt] : [kin, false, false];
}
function tieKin(w, o, v) {
  if (isE(o) !== isE(v)) return 0;
  const id = idOf(w, o); if (!kindred(idOf(w, v), id)) return 0;
  const m = isE(o) ? mindOf(w, o) : mindOfC(o); let near = 0;
  if (isE(o)) {
    const f = w.get(o, 'Family'), g = w.get(v, 'Family');
    if (f?.partner === v || f?.mother === v || f?.father === v || g?.mother === o || g?.father === o) near = 0.7;
    else if (f?.mother != null && f.mother === g?.mother) near = 0.5;
  } else if (o.mate === v || v.mate === o || o.mom === v) near = 0.7;
  const pack = DEFENSE[id]?.ally ?? (SPECIES[id]?.herd ? 0.2 : 0);         // los que viven en grupo se ayudan; el solitario, casi nunca
  return Math.max(near * (0.6 + 0.6 * m.social), pack * (0.35 + 0.9 * m.social) * (youngX(w, v) ? 1.25 : 1));
}
const seesIt = (w, o, x, v) => {                                          // ¿se enteró? viendo u oyendo al agresor, o al que atacan
  const p = at(w, o), q = at(w, x), d = gap(p, q);
  if (isE(o)) return isE(x) ? perceives(w, o, x, d, q) : d < (SPECIES[idOf(w, o)]?.sight ?? 7) * (w.get(o, 'Brain').asleep ? 0.3 : 0.9) || isE(v) && aliveX(w, v) && perceives(w, o, v, gap(p, at(w, v)), at(w, v));
  return notices(w, o, isE(x) ? { e: x, x: q.x, y: q.y } : { x: q.x, y: q.y, noise: 8 }, d, false);
};
// Se va, cada uno con su cuerpo.
export function runAway(w, o, x, tick) {
  const q = at(w, x), H = holder(w, o); H.ire = null;
  if (isE(o)) { if (H.inDen || H.burrow != null) return; H.retreat = { x: q.x, y: q.y, until: tick + 200 }; H.protect = null; H.asleep = H.resting = false; H.nextThink = tick; }
  else { H.wrath = null; H.spo = null; hooks.flee?.(H, { x: q.x, y: q.y, k: idOf(w, x) }, tick); }
}
hooks.saw = saw;
export function saw(w, grid, tick, x, v, dead) {
  const q = at(w, v) ?? at(w, x), k = idOf(w, x);
  const folk = isE(v) && w.has(v, 'Person') && !(isE(x) && w.has(x, 'Person'));
  const one = o => {
    if (folk && isE(o) && o !== v && w.has(o, 'Person') && gap(at(w, o), q) < FAR && aliveX(w, o) && seesIt(w, o, x, v)) { const c = careFor(w, o, v); if (c > 0.6) resents(w, o, x, c - 0.3, dead, tick); return; }   // vio que le pegaban a alguien que quiere: de ese animal no se olvida
    if (o === x || o === v || isE(o) && w.has(o, 'Person') || Math.abs(at(w, o).x - q.x) > FAR || Math.abs(at(w, o).y - q.y) > FAR || !aliveX(w, o)) return;   // (la gente: ai/stand.js)
    const H = holder(w, o); if (!H || madOf(H, tick) || H.away || H.inside || !seesIt(w, o, x, v)) return;
    const m = isE(o) ? mindOf(w, o) : mindOfC(o), [tie, kid, debt] = tieOf(w, o, v), same = kindred(k, idOf(w, o));
    remember(H, 'danger', Math.floor(q.x), Math.floor(q.y), tick, dead ? 0.8 : 0.4, k); if (H.ease) spoilEase(H, keyOf(x), tick, same ? 0.1 : 0.4);   // atacó a uno: la confianza se le va casi toda
    if (!same && fearOf(H, k, tick) < 0.6) learnFear(H, k, (dead ? 0.12 : 0.05) * (1 + tie), tick, true);   // lo aprende mirando
    resents(w, o, x, tie, dead, tick); if (dead && isE(o)) mourn(w, o, keyOf(v), tick);
    const S = isE(o) ? w.get(o, 'Vital') : null; if (S) S.stress = Math.min(1, (S.stress ?? 0) + (dead ? 0.16 : 0.07) * (0.4 + tie + m.nervous));
    if (tie > 0.08 && !youngX(w, o) && !calmOf(H, tick)) provoke(w, o, x, tie * (kid ? 1.1 : dead ? 0.9 : 0.65), tick, kid && !dead ? 'caza' : dead ? 'venganza' : 'suyos', kid && !dead ? keyOf(v) : null);
    const up = standsUp(w, o, x, tick);
    if (up) { if (debt) paid(w, o, v, tick); if (isE(o)) { H.retreat = null; H.nextThink = Math.min(H.nextThink, tick); } count(grid, `sale:${idOf(w, o)}>${k}`); }
    else if (gap(at(w, o), at(w, x)) < 8 * (0.6 + 0.6 * m.nervous + 0.2 * (1 - m.bold)) && canReach(w, grid, x, o) && dreads(w, o, x, tick)) { runAway(w, o, x, tick); count(grid, `escapa:${idOf(w, o)}>${k}`); }
  };
  for (const o of w.query('Species', 'Position', 'Brain', 'Health')) if (!w.has(o, 'Carcass')) one(o);
  for (const c of grid.critters ?? []) if (!c.gone && c.mi && c.x != null && hasMind(c)) one(c);
}
const canReach = (w, grid, x, o) => within(grid, isE(x) ? { dry: true } : GO[x.k] ?? { dry: true }, { id: isE(o) ? '' : o.k, p: at(w, o) });

// ---- el que ve venir a uno fuera de sí ---- (critters.js, cada diez pasos)
export function madWatch(w, grid, tick, night) {
  if (!anyMad(tick)) return;
  const L = []; for (const e of w.query('Species', 'Position', 'Brain', 'Health')) if (madOf(w.get(e, 'Brain'), tick) && !w.has(e, 'Carcass')) L.push(e);
  for (const c of grid.critters ?? []) if (!c.gone && madOf(c, tick)) L.push(c);
  if (!L.length) return;
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || !c.mi || !hasMind(c) || madOf(c, tick) || c.wrath || c.panic || dozing(c) || tick < (c.wary ?? 0)) continue;
    for (const x of L) {
      const q = at(w, x), d = gap(c, q), r = (holder(w, x).mad.foe === c.e ? 5 : 3.2) * fleeScale(c, tick); if (d > r || !canReach(w, grid, x, c)) continue;
      if (!notices(w, c, isE(x) ? { e: x, x: q.x, y: q.y } : { x: q.x, y: q.y, noise: 6 }, d, night) || standsUp(w, c, x, tick) || !dreads(w, c, x, tick)) continue;
      c.wary = tick + 40; runAway(w, c, x, tick); break;
    }
  }
  const small = L.filter(x => !isE(x)); if (!small.length) return;
  for (const e of w.query('Species', 'Position', 'Brain', 'Health')) {
    if (w.has(e, 'Person') || w.has(e, 'Carcass')) continue; const b = w.get(e, 'Brain'), p = w.get(e, 'Position'); if (b.asleep || b.inDen || madOf(b, tick) || b.retreat && tick < b.retreat.until) continue;
    for (const x of small) {
      const d = gap(p, x); if (d > 12 || d > fleeDistance(w, e) * (x.mad.foe === e ? 1.1 : 0.7) || !canReach(w, grid, x, e)) continue;
      if (seesIt(w, e, x, null) && !standsUp(w, e, x, tick) && dreads(w, e, x, tick)) { runAway(w, e, x, tick); break; }
    }
  }
}

// ---- correr ----
const RUN = { polar: 1.35, jaguar: 1.3, anteater: 1.15, caiman: 1.1, heron: 1 };
export const runner = c => c.k in RUN;
export function bolt(c, from, tick) {
  if (c.nb || c.lab || c.egg || c.cp || (c.z ?? 0) > 0.3 && c.k !== 'heron') return;                      // (el jaguar arriba de un árbol ya está a salvo)
  if (c.panic) { c.panic.x = from.x; c.panic.y = from.y; c.panic.until = tick + 110; return; }
  for (const k of ['prey', 'meal', 'go', 'spo', 'play', 'pose']) if (c[k] != null) c[k] = null;
  const m = mindOfC(c); c.panic = { x: from.x, y: from.y, until: tick + 80 + Math.round(90 * m.nervous), far: 6 + 6 * (1 - m.bold), a: 0 };
}
export function runStep(grid, c, tick) {
  const R = c.panic; if (!R) return false;
  const K = GO[c.k], air = !!K.air, mom = c.young && c.mom && !c.mom.gone ? c.mom : null, d = gap(c, R);
  const stop = () => { c.panic = null; if (air) { c.z = 0; c.s = 'wade'; } else c.s = c.k === 'caiman' ? 'trek' : 'walk'; c.t = 60; c.tx = c.x; c.ty = c.y; };
  if (tick > R.until || d > R.far) { if (!air) { stop(); return false; } if ((c.z ?? 0) > 0.08) { c.z -= 0.06; return true; } stop(); return false; }
  const a0 = Math.atan2(c.y - R.y, c.x - R.x) + R.a; let gx = Math.cos(a0) * 3, gy = Math.sin(a0) * 3;
  if (mom && gap(mom, c) > 1.2 && gap(mom, R) > d * 0.7) { gx = mom.x - c.x; gy = mom.y - c.y; }          // la cría corre a esconderse con la madre
  if (air) c.z = Math.min(1.4, (c.z ?? 0) + 0.06);
  for (const k of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
    const co = Math.cos(k), si = Math.sin(k), x0 = c.x, y0 = c.y;
    if (move(grid, c, K, c.x + gx * co - gy * si, c.y + gx * si + gy * co, RUN[c.k] * (c.young ? 0.9 : 1), {}) && gap(c, { x: x0, y: y0 }) > 0.004) { if (k) R.a = Math.max(-1.6, Math.min(1.6, R.a + k * 0.2)); return true; }
  }
  stop(); return false;                                                   // acorralado
}
