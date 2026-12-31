// La mente del águila: qué quiere hacer ahora. Hasta la v791 seguía una rutina: salían todas a las 7 y volvían a las 18:18, a la segunda presa dejaban de cazar, la pareja
// era la que quedara más cerca, ponían todas el mismo día y los pichones se iban a una edad fija. Ahora cada una pesa lo que siente (ai/critter-brain.js):
// · Las de verdad pasan posadas casi ocho de cada diez horas del día (ielc.libguides.com/sdzg/factsheets/goldeneagle/behavior): sale la que tiene hambre, la que
//   busca pareja, la que junta ramas o la inquieta. Desde el árbol también mira y se larga si ve algo.
// · Los dos bailan en el aire, subiendo y cayendo en picada, y casi siempre siguen juntos toda la vida. Ella empolla la mayor parte del tiempo y él la releva un rato.
//   El segundo huevo llega días después: ese pichón nace más chico, y si falta comida el mayor le gana de mano (en.wikipedia.org/wiki/Reproduction_and_life_cycle_of_the_golden_eagle).
// · Caza donde ya le fue bien (ai/spots.js). Cuántos huevos pone, o si pone, sale de cómo le viene yendo (o.rate).
import { decide } from './critter-brain.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { waitsFood } from '../world/brood.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { hash } from '../core/rng.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 613, k);   // lo suyo: una madruga y otra no
// sticks: ramas para arreglar el nido. warm, chill: calor que pide cada huevo y frío que aguanta (en días). gap: cuánto tarda en llegar otro huevo. fly, go: desde cuándo puede
// tirarse del nido y desde cuándo irse. apart: el terreno que cuida cada pareja. far: hasta dónde ve a otra en el cielo.
export const KIN = {
  eagle: { sticks: 5, warm: 1.8, chill: 0.5, gap: 0.35, fly: 1.1, go: 2.2, apart: 42, far: 45 },
};
export const awakeAt = (o, hour) => hour >= 6.2 + own(o, 1) * 1.6 && hour < 17.6 + own(o, 2) * 1.4;
export const allOf = (grid, k) => onesOf(grid, k).filter(c => c.k === k && !c.gone);
export const mateOf = o => o.mate && !o.mate.gone && o.mate.mate === o ? o.mate : null;
export const clutchOf = o => o.eggs ? o : mateOf(o)?.eggs && o.mate.home === o.home ? o.mate : null;   // quién de los dos lleva la cuenta de los huevos
export const learnRate = (o, got) => { o.rate = Math.round(((o.rate ?? 0.5) * (got ? 0.8 : 0.93) + (got ? 0.2 : 0)) * 1000) / 1000; };
const ageOf = (c, tick) => (tick - (c.born ?? 0)) / DAY;

// Cuánto le piden comida los suyos. Al que ya vuela le van aflojando: que aprenda.
export function cryOf(grid, o, tick) {
  if (o.young) return 0;
  let a = 0; for (const c of allOf(grid, o.k)) if (waitsFood(c, o)) a = Math.max(a, (1 - (c.vf ?? 1)) * (c.young && !c.nest ? clamp(1.3 - (ageOf(c, tick) - 1.5) * 0.4, 0.15) : 1));
  return a;
}
// Con lluvia espera, hasta que el hambre (o el coraje) puede más.
export const flies = (o, env) => awakeAt(o, env.hour) && (!env.wet || (o.vf ?? 1) < 0.5 + mindOfC(o).bold * 0.3);

export function eagleWant(grid, rng, o, env, prey) {
  const m = mindOfC(o), vf = o.vf ?? 1, out = flies(o, env), pal = mateOf(o), nest = clutchOf(o), cry = cryOf(grid, o, env.tick), S = {}, add = {};
  o.kidsHungry = cry > 0.25;
  if (cry > 0.15) { const k = cry * (0.75 + m.social * 0.4); add[prey ? 'Hunt' : 'Explore'] = k; }   // los oye pedir: si no ve nada, sale a buscar
  const bored = clamp((env.tick - (o.sat ?? env.tick)) / (DAY * 0.4)) * (0.15 + m.active * 0.35);   // mucho rato en la rama: le pican las alas
  if (vf < 0.85) { const k = prey ? 'Hunt' : 'Explore'; add[k] = (add[k] ?? 0) + (0.85 - vf) * 1.3; }
  add.Explore = (add.Explore ?? 0) + bored;
  add.Rest = 0.1 + vf * 0.14;                                              // con la panza llena, lo suyo es mirar desde una rama
  if (nest && !o.young) {
    const sat = pal?.sit, cold = clamp((nest.eggs.cool ?? 0) / (KIN[o.k].chill * DAY)) * 0.8;
    S.Brood = sat ? (o.sex === 'F' && vf > 0.6 ? 0.55 : 0) : (o.sex === 'F' ? 0.8 : 0.3 + m.social * 0.15) + cold - (vf < 0.3 ? 0.5 : vf < 0.45 && !o.sit ? 0.25 : 0);
  }
  if (pal && !nest && !o.young && out && mends(o, pal, env)) S.Den = 0.4 + m.active * 0.2 + bored * 0.5;
  if (!pal && !o.young && out) S.Court = 0.3 + m.social * 0.2;
  return decide(o, env.tick, rng, {
    can: ['Hunt', 'Explore', 'Rest', 'Sleep', 'Groom', 'Brood', 'Den', 'Court'], prey: prey && out ? 1 : 0, huntBelow: 0.85, night: !awakeAt(o, env.hour), extra: S, add,
    scale: out ? { Explore: 0.6 } : { Hunt: 0 }, ...(out ? {} : { can: ['Rest', 'Sleep', 'Groom', 'Brood'] }),
  });
}
export const stays = want => want === 'Rest' || want === 'Sleep' || want === 'Groom' || want === 'Brood';

// ---- la pareja ----
const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
export const appeal = (f, m) => 0.25 * (m.vh ?? 1) + 0.25 * (m.vf ?? 0.6) + 0.15 * (m.rate ?? 0.5) + (m.floater ? 0 : 0.12) + (hash(f.e ?? 0, m.e ?? 0, 83) - 0.5) * 0.35 + (f.exE === m.e ? 0.4 : 0) - (kin(f, m) ? 0.6 : 0);
// Mira a los que bailan en el cielo (a un águila se la ve de lejos). Cuanto más tiempo lleva sola, menos pide.
export function suitor(grid, f, tick) {
  f.looks ??= tick; let best = null, bs = 0.62 - ((tick - f.looks) / DAY) * 0.12;
  for (const m of allOf(grid, f.k)) if (m.sex === 'M' && !m.young && !mateOf(m) && m.s === 'soar' && m.want === 'Court' && Math.hypot(m.x - f.x, m.y - f.y) < KIN[f.k].far) { const s = appeal(f, m); if (s > bs) { bs = s; best = m; } }
  return best;
}
// ---- el nido ----
const F = (a, b) => a.sex === 'F' ? a : b;
export const mends = (o, pal, env) => F(o, pal).bredYear !== env.year && (F(o, pal).twigs ?? 0) < KIN[o.k].sticks && (o.vf ?? 0) > 0.45 && !o.floater;
// ¿Pone? Cuántos huevos, o 0 si todavía no. yearAt: cuánto va del año (0 a 1).
export function clutch(f, m, env, yearAt) {
  const vf = f.vf ?? 0.6, rate = f.rate ?? 0.5;
  if (f.bredYear === env.year || (f.twigs ?? 0) < KIN[f.k].sticks || yearAt < own(f, 3) * 0.25 || yearAt > 0.7 || vf < 0.55 || (m.vf ?? 0.6) < 0.4 || rate < 0.25 || breedBlockC(f)) return 0;
  return rate + vf > 1.15 ? 2 : 1;
}
// ---- los hijos ----
export const fledges = (c, tick) => { const d = ageOf(c, tick), m = mindOfC(c); return d > KIN[c.k].fly && (d - KIN[c.k].fly) * 0.9 + m.bold * 0.35 + (c.vf ?? 0.6) * 0.3 - m.nervous * 0.25 > 0.6; };   // se tira cuando se anima
export const goesAway = (c, tick) => { const d = ageOf(c, tick), m = mindOfC(c); return d > KIN[c.k].go && (d > 7 || (c.rate ?? 0.5) * 0.6 + m.bold * 0.3 + m.curious * 0.2 - m.social * 0.1 + (d - KIN[c.k].go) * 0.35 > 0.95); };   // ya caza sola: se va a buscar lo suyo

export function eagleThought(c) {
  if (c.young && c.nest || c.prey || c.s === 'eat') return '';
  if (c.twig) return 'Esta rama va justo en el borde del nido.';
  if (c.sit && c.sex === 'M') return 'Le cuido los huevos mientras ella estira las alas y come algo.';
  switch (c.want) {
    case 'Den': return 'Al nido le faltan ramas nuevas antes de los huevos.';
    case 'Court': return c.sex === 'M' ? 'Subo, cierro las alas y me dejo caer: que me vean desde lejos.' : 'Vuelo alto y miro quién baila por acá.';
    case 'Explore': return c.floater ? 'Busco un árbol grande que no sea de nadie.' : c.rich ? 'Voy adonde la otra vez me fue bien.' : '';
    case 'Rest': return (c.vf ?? 0) > 0.75 ? 'Ya comí. Desde esta rama veo todo.' : '';
    default: return '';
  }
}
export function eagleLife(c, times) {
  const out = [], n = (c.spots?.length ?? 0) / 4;
  if (n) out.push(`Conoce ${times(n, 'un buen lugar', 'buenos lugares')} para cazar`);
  if (mateOf(c)) out.push(c.sex === 'F' ? 'Eligió a su pareja viéndola volar' : 'Tiene pareja: lo eligió ella');
  return out;
}
