// La vida en grupo y el clima en el cuerpo, como en los animales de verdad:
// · Jerarquía y líder: en cada manada hay un orden. Manda el más grande, fuerte y valiente; en las manadas de vacas,
//   ovejas, cabras, ciervos y chanchos pesa también la edad: la que guía es la hembra vieja que sabe dónde hay pasto y
//   agua (la matriarca). En la bandada de gallinas manda el gallo; en la manada de lobos, la pareja que cría. La manada
//   pasea detrás de su líder; los de más rango comen primero y los de abajo les dejan el mejor pasto. El macho joven de
//   abajo de todo se termina yendo a buscar su lugar (como los ciervos jóvenes, que dejan el grupo donde nacieron).
// · Caza en equipo (lobos): el que sale a cazar arrastra a los de su manada que andan cerca. Uno corre detrás de la presa y
//   los otros se abren por los costados para cortarle el paso. Como en Yellowstone, hasta cuatro lobos ayudan de verdad;
//   los que sobran se quedan atrás, esperando, para que no los pateen (MacNulty y otros, 2012).
// · Elegir pareja: la hembra elige. No acepta a un macho enfermo, muy rengo o mucho peor que otro que tiene a la vista
//   (el más grande, sano, el que ganó las peleas de celo). Y no se cruzan parientes cercanos (madre, padre, hermanos):
//   se reconocen.
// · Frío y calor: al mediodía de verano todos buscan sombra; los lobos, los zorros y los osos jadean con la boca abierta;
//   el jabalí y el chancho, que no transpiran, se revuelcan en el barro de la orilla (y el barro además les saca los
//   bichos). En las noches de invierno los de manada duermen apiñados (gastan menos) y el que queda solo con la nieve tiembla.
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from './mind.js';
import { senescence, vitalOf } from './vitality.js';

const MATRIARCH = new Set(['cow', 'sheep', 'goat', 'deer', 'pig', 'boar']);   // guía la hembra vieja
const groupy = sp => !!(sp.herd || sp.pack);
const sameKind = (w, a, b) => w.get(a, 'Species').id === w.get(b, 'Species').id;

// ---- jerarquía ----
// Rango: tamaño, salud, valentía y edad (el viejo gastado baja). Las crías no cuentan.
export function rankOf(w, e) {
  if (!w.has(e, 'Age') || lifeStage(w, e) === 'young') return 0;
  const id = w.get(e, 'Species').id, g = w.get(e, 'Genes'), h = w.get(e, 'Health'), a = w.get(e, 'Age');
  const male = w.get(e, 'Sex')?.sex === 'M', mind = mindOf(w, e), sen = senescence(w, e);
  let r = (g?.size ?? 1) * (0.6 + 0.4 * h.hp / h.max) * (0.75 + 0.5 * mind.bold) * (1 - 0.5 * sen);
  if (MATRIARCH.has(id)) r *= male ? 0.9 : 1 + 0.9 * Math.min(1, a.ticks / a.max);   // la vieja sabe: guía ella
  else if (id === 'chicken') r *= male ? 1.6 : 1;                                      // el gallo
  else if (id === 'wolf') r *= 1 + 0.4 * Math.min(1, a.ticks / a.max) + (w.get(e, 'Family')?.children ? 0.3 : 0);   // la pareja que cría
  return r;
}
// Los suyos a menos de r casillas (adultos y crías), sin los del corral.
export function groupOf(w, e, r = 10) {
  const p = w.get(e, 'Position'), out = [];
  for (const o of w.query('Species', 'Position', 'Brain')) {
    if (o === e || !sameKind(w, e, o) || w.has(o, 'Person') || w.get(o, 'Livestock')?.penned) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) <= r && Math.abs(q.y - p.y) <= r) out.push(o);
  }
  return out;
}
// El líder de su manada (cada tanto lo vuelve a mirar). null si no es de manada o el líder es él.
export function leaderOf(w, e, tick) {
  const sp = SPECIES[w.get(e, 'Species').id], b = w.get(e, 'Brain');
  if (!groupy(sp) || w.has(e, 'Livestock') || !b) return null;
  if (b.lead && tick < b.lead.until) return b.lead.e != null && w.has(b.lead.e, 'Brain') ? b.lead.e : null;
  let best = null, br = rankOf(w, e), n = 0, below = 0;
  for (const o of groupOf(w, e, 12)) {
    const r = rankOf(w, o);
    if (r > 0) n++;
    if (r < br && r > 0) below++;
    if (r > br) { br = r; best = o; }
  }
  b.lead = { e: best, until: tick + 300, n: n + 1, place: n + 1 - below };   // place: 1 = el que manda
  return best;
}
export function rankText(w, e, tick) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || w.has(e, 'Livestock') || lifeStage(w, e) === 'young') return '';
  leaderOf(w, e, tick);
  const L = w.get(e, 'Brain').lead, fem = w.get(e, 'Sex')?.sex === 'F', id = w.get(e, 'Species').id;
  if (!L || L.n < 2) return '';
  if (L.place === 1) return id === 'wolf' ? `${fem ? 'La loba' : 'El lobo'} que manda en la manada: ${fem ? 'ella' : 'él'} decide adónde van y cazan detrás.`
    : MATRIARCH.has(id) && fem ? 'La que guía la manada: la siguen al pasto y al agua, y come primero.' : `${fem ? 'La' : 'El'} que manda en el grupo: come primero.`;
  const flock = sp.roosts || sp.eggs ? 'la bandada' : 'la manada';   // las aves andan en bandada, no en manada
  return `${L.place}º de ${L.n} en el orden de ${flock}: sigue ${L.e != null && w.get(L.e, 'Sex')?.sex === 'F' ? 'a la que guía' : 'al que manda'} y le deja el mejor lugar.`;
}
// Para la ficha: su lugar en la manada, y cómo le fue buscando pareja.
export function socialText(w, e, tick) {
  const b = w.get(e, 'Brain'), out = [], r = rankText(w, e, tick);
  if (r) out.push(r);
  if (b?.rutWins) out.push(`Ganó ${b.rutWins === 1 ? 'una pelea' : b.rutWins + ' peleas'} por las hembras.`);
  if (b?.rejected && tick - b.rejected.at < TICKS_PER_DAY * 2)
    out.push(b.rejected.why === 'pariente' ? 'Hace poco una hembra lo rechazó: era de su familia, y no se cruzan entre parientes.'
      : b.rejected.why === 'flojo' ? 'Hace poco una hembra lo rechazó: lo vio flaco o débil, y busca uno más fuerte.' : 'Hace poco una hembra lo rechazó.');
  return out.join(' ');
}
// Adónde pasea el que sigue al líder: cerca de él, del lado de atrás. null si no hay a quién seguir.
export function followSpot(w, e, tick, rng) {
  const l = leaderOf(w, e, tick);
  if (l == null) return null;
  const q = w.get(l, 'Position');
  return [Math.round(q.x + (rng() - 0.5) * 5), Math.round(q.y + (rng() - 0.5) * 5)];
}
// Los de más rango que están comiendo cerca: a esos les cede el lugar (yieldAt: cuánto le pesa comer en esa casilla).
export function yielders(w, e) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || w.has(e, 'Livestock')) return [];
  const me = rankOf(w, e), out = [];
  for (const o of groupOf(w, e, 20)) {
    const j = w.get(o, 'Brain').job?.type;
    if ((j === 'Graze' || j === 'Root' || j === 'EatBerries') && rankOf(w, o) > me * 1.1) out.push(w.get(o, 'Position'));
  }
  return out;
}
export function yieldAt(list, tx, ty) {
  let c = 0;
  for (const q of list) { const d = Math.hypot(q.x - tx - 0.5, q.y - ty - 0.5); if (d < 1.8) c += (1.8 - d) * 0.25; }
  return c;
}
// El macho joven de abajo de todo se va de la manada (una vez): adónde va. Solo en manadas de 5 o más.
export function disperseSpot(ctx, e, x, y) {
  const { w, tick, grid, rng } = ctx, b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id], a = w.get(e, 'Age');
  if (!sp.herd || b.left || w.get(e, 'Sex')?.sex !== 'M' || w.has(e, 'Livestock') || lifeStage(w, e) !== 'adult' || a.ticks > sp.adultDays * TICKS_PER_DAY * 2) return null;
  leaderOf(w, e, tick);
  const L = b.lead;
  if (!L || L.n < 5 || L.place < L.n - 1) return null;                // no es de los de abajo
  if (rng() > 0.15) return null;
  b.left = tick;
  for (let k = 0; k < 8; k++) {
    const t = grid.nearbyTile(rng, x, y, 26);
    if (t && Math.hypot(t[0] - x, t[1] - y) > 14) { b.home = t; return t; }
  }
  return null;
}

// ---- pareja ----
// ¿Son parientes cercanos? (madre, padre, hijos, hermanos)
export function kin(w, a, b) {
  const A = w.get(a, 'Family'), B = w.get(b, 'Family');
  if (!A || !B) return false;
  if (A.mother === b || B.mother === a || A.father === b || B.father === a) return true;
  return (A.mother != null && A.mother === B.mother) || (A.father != null && A.father === B.father);
}
// Lo que la hembra ve en un macho: tamaño, salud, que no esté enfermo ni rengo ni gastado, y si ganó peleas de celo.
export function quality(w, m, tick) {
  const g = w.get(m, 'Genes'), h = w.get(m, 'Health'), v = vitalOf(w, m), b = w.get(m, 'Brain');
  return (g?.size ?? 1) * (0.5 + 0.5 * h.hp / h.max) * (1 - 0.6 * (v?.ill?.sev ?? 0)) * (1 - 0.5 * (v?.injury?.sev ?? 0)) * (1 - 0.4 * senescence(w, m))
    * (b?.rutWonAt != null && tick - b.rutWonAt < 3 * TICKS_PER_DAY ? 1.3 : 1);
}
// ¿Lo acepta ella? Devuelve null si sí, o el porqué si no.
export function refuses(w, f, m, tick) {
  if (kin(w, f, m)) return 'pariente';
  const v = vitalOf(w, m);
  if ((v?.ill?.sev ?? 0) > 0.3 || (v?.injury?.sev ?? 0) > 0.5) return 'flojo';
  const sp = SPECIES[w.get(f, 'Species').id], p = w.get(f, 'Position'), mine = quality(w, m, tick);
  for (const o of w.query('Species', 'Position', 'Sex', 'Health')) {     // otro macho mucho mejor, a la vista y libre
    if (o === m || o === f || !sameKind(w, f, o) || w.get(o, 'Sex').sex !== 'M' || w.has(o, 'Person') || lifeStage(w, o) !== 'adult' || kin(w, f, o)) continue;
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - p.x, q.y - p.y) > sp.sight) continue;
    if (quality(w, o, tick) > mine * 1.25 && (w.get(o, 'Brain')?.beatenUntil ?? 0) <= tick) return 'otro';
  }
  return null;
}

// ---- caza en equipo ----
const PACK_HELP = 4;
// El lobo que sale a cazar llama a los de su manada que andan cerca, despiertos y sin estar comiendo.
export function recruit(ctx, e, t) {
  const { w, tick } = ctx, sp = SPECIES[w.get(e, 'Species').id];
  if (!sp.pack || t == null || w.has(t, 'Carcass')) return 0;
  let n = 0;
  for (const o of groupOf(w, e, 10)) {
    const b = w.get(o, 'Brain'), nd = w.get(o, 'Needs');
    if (b.asleep || lifeStage(w, o) === 'young' || b.job?.type === 'Hunt' || (nd?.hunger ?? 0) > 0.92 || (vitalOf(w, o)?.injury?.sev ?? 0) > 0.4) continue;
    b.packHunt = { t, by: e, until: tick + 500 };
    n++;
  }
  return n;
}
// Cuántos de su manada persiguen esa presa ahora (y en qué lugar llegó él).
export function huntersOn(w, e, t) {
  let n = 0, before = 0;
  for (const o of w.query('Brain', 'Species')) {
    const j = w.get(o, 'Brain').job;
    if (j?.type === 'Hunt' && j.target === t && sameKind(w, e, o)) { n++; if (o < e) before++; }
  }
  return { n, before };
}
// El lobo que flanquea: apunta a un costado de la presa, un poco por delante de hacia donde corre.
export function flankTarget(w, e, t, side) {
  const q = w.get(t, 'Position'), m = w.get(t, 'Mover'), p = w.get(e, 'Position');
  let hx = m?.vx ?? 0, hy = m?.vy ?? 0, hl = Math.hypot(hx, hy);
  if (hl < 0.01) { hx = q.x - p.x; hy = q.y - p.y; hl = Math.hypot(hx, hy) || 1; }
  hx /= hl; hy /= hl;
  return [Math.round(q.x + hx * 2.5 - hy * 3 * side), Math.round(q.y + hy * 2.5 + hx * 3 * side)];
}
export { PACK_HELP };

// ---- frío y calor ----
// ¿Hace calor ahora? (mediodía de verano)
export const hot = (grid, hour) => (grid.season ?? 0) === 1 && hour >= 11 && hour < 16.5;
export const cold = grid => (grid.season ?? 0) === 3 || grid.weather === 'snow';
const PANT = new Set(['wolf', 'fox', 'bear', 'boar', 'pig', 'chicken']);
// ¿Jadea? Con calor y al sol (o después de correr con calor). Para dibujar.
export function panting(w, e, grid, hour) {
  if (!hot(grid, hour) || !PANT.has(w.get(e, 'Species').id)) return false;
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (b?.mudUntil > (grid.tickNow ?? 0)) return false;
  const i = Math.floor(p.y) * grid.w + Math.floor(p.x);
  return !(grid.tree?.[i] || grid.bush?.[i]) || w.get(e, 'Mover')?.run;
}
// Dónde dormir apiñado: al lado de uno de los suyos que ya duerme (o va a dormir), en invierno.
export function huddleSpot(w, e, grid) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!groupy(sp) || !cold(grid)) return null;
  const p = w.get(e, 'Position');
  let best = null, bd = 7;
  for (const o of groupOf(w, e, 7)) {
    const b = w.get(o, 'Brain'), q = b.asleep ? w.get(o, 'Position') : b.job?.type === 'Sleep' && b.job.spot ? { x: b.job.spot[0] + 0.5, y: b.job.spot[1] + 0.5 } : null;
    if (!q) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = [Math.floor(q.x), Math.floor(q.y)]; }
  }
  if (!best) return null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) if (grid.passable(best[0] + dx, best[1] + dy)) return [best[0] + dx, best[1] + dy];
  return best;
}
// ¿Duerme apiñado? (uno de los suyos durmiendo pegado)
export function huddled(w, e) {
  const p = w.get(e, 'Position');
  for (const o of groupOf(w, e, 1.6)) if (w.get(o, 'Brain').asleep) { const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 1.6) return true; }
  return false;
}
// ¿Tiembla de frío? Despierto, quieto, con nieve, y sin los suyos cerca.
export function shivering(w, e, grid) {
  if (grid.weather !== 'snow' || w.get(e, 'Brain')?.asleep) return false;
  const sp = SPECIES[w.get(e, 'Species').id];
  return !sp.hibernates && (!groupy(sp) || (w.get(e, 'Needs')?.social ?? 1) < 0.4) && (w.get(e, 'Needs')?.fat ?? 0) < 0.4;
}
export const clamp01 = v => clamp(v, 0, 1);
