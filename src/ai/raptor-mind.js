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
  vulture: { sticks: 0, warm: 1.8, chill: 0.5, gap: 1, fly: 1.5, go: 2.6, apart: 2, far: 60 },
  owl: { sticks: 0, warm: 1.8, chill: 0.5, gap: 0.2, fly: 0.8, go: 1.9, apart: 15, far: 45 },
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
// El joven que ya vuela pero todavía caza mal: pide. Cada día un poco menos.
const begs = (o, tick) => Math.max(0, (1 - (o.vf ?? 1)) * 1.3 - (o.rate ?? 0.5) * 0.4 - Math.max(0, ageOf(o, tick) - KIN[o.k].go) * 0.25);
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
  if (o.young) S.Beg = begs(o, env.tick);
  return decide(o, env.tick, rng, {
    can: ['Hunt', 'Explore', 'Rest', 'Sleep', 'Groom', 'Brood', 'Den', 'Court', 'Beg'], prey: prey && out ? 1 : 0, huntBelow: 0.85, night: !awakeAt(o, env.hour), extra: S, add,
    scale: out ? { Explore: 0.6 } : { Hunt: 0 }, ...(out ? {} : { can: ['Rest', 'Sleep', 'Groom', 'Brood', 'Beg'] }),
  });
}
export const stays = want => want === 'Rest' || want === 'Sleep' || want === 'Groom' || want === 'Brood' || want === 'Beg';

// ---- la pareja ----
const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
export const appeal = (f, m) => 0.25 * (m.vh ?? 1) + 0.25 * (m.vf ?? 0.6) + 0.15 * (m.rate ?? 0.5) + (m.floater ? 0 : 0.12) + (hash(f.e ?? 0, m.e ?? 0, 83) - 0.5) * 0.35 + (f.exE === m.e ? 0.4 : 0) - (kin(f, m) ? 0.6 : 0);
// Mira a los que bailan en el cielo (a un águila se la ve de lejos), o escucha a los que ululan. Cuanto más tiempo lleva sola, menos pide.
export function suitor(grid, f, tick) {
  f.looks ??= tick; let best = null, bs = 0.62 - ((tick - f.looks) / DAY) * 0.12;
  for (const m of allOf(grid, f.k)) if (m.sex === 'M' && !m.young && !mateOf(m) && (f.k === 'owl' ? tick - (m.callAt ?? -1e9) < 900 : m.s === 'soar' && m.want === 'Court') && Math.hypot(m.x - f.x, m.y - f.y) < KIN[f.k].far) { const s = appeal(f, m); if (s > bs) { bs = s; best = m; } }
  return best;
}
// ---- el nido ----
const F = (a, b) => a.sex === 'F' ? a : b;
export const mends = (o, pal, env) => F(o, pal).bredYear !== env.year && (F(o, pal).twigs ?? 0) < KIN[o.k].sticks && (o.vf ?? 0) > 0.45 && !o.floater;
// ¿Pone? Cuántos huevos, o 0 si todavía no. yearAt: cuánto va del año (0 a 1).
export function clutch(f, m, env, yearAt) {
  const vf = f.vf ?? 0.6, rate = f.rate ?? 0.5;
  if (f.bredYear === env.year || (f.twigs ?? 0) < KIN[f.k].sticks || yearAt < own(f, 3) * 0.25 || yearAt > 0.7 || vf < 0.55 || (m.vf ?? 0.6) < 0.4 || rate < 0.25 || breedBlockC(f)) return 0;
  if (f.k === 'owl') {                                                      // en los años de pocos ratones ponen uno o ninguno; en los buenos, más (en.wikipedia.org/wiki/Breeding_biology_of_the_tawny_owl)
    const got = (f.caught ?? 0) + (m.caught ?? 0);                         // lo que cazaron estos días (una pareja que come lo justo caza unos 0,7 por noche)
    return got < 1.3 ? 0 : got < 2.2 ? 1 : got < 3.2 ? 2 : 3;
  }
  if (f.k === 'vulture') return 1;                                          // un solo huevo, siempre
  return rate + vf > 1.15 ? 2 : 1;
}
// ---- los hijos ----
export const fledges = (c, tick) => { const d = ageOf(c, tick), m = mindOfC(c); return d > KIN[c.k].fly && (d - KIN[c.k].fly) * 0.9 + m.bold * 0.35 + (c.vf ?? 0.6) * 0.3 - m.nervous * 0.25 > 0.6; };   // se tira cuando se anima
export const goesAway = (c, tick) => { const d = ageOf(c, tick), m = mindOfC(c); return d > KIN[c.k].go && (d > 7 || (c.rate ?? 0.5) * 0.6 + m.bold * 0.3 + m.curious * 0.2 - m.social * 0.1 + (d - KIN[c.k].go) * 0.35 > 0.95); };   // ya caza sola: se va a buscar lo suyo

// ---- el búho ----
// Hasta la v792 salían y volvían a la misma hora, la pareja era la que quedara más cerca y ponían todos el mismo día. Ahora:
// · Cada uno tiene su hora, y el que pasa hambre (o tiene pichones que chillan) sale antes de que oscurezca y vuelve con el sol. Los de verdad también, algunas veces.
// · El macho sin pareja ulula desde su árbol; ella lo oye de lejos, va y decide. El pichón que ya vuela sigue pidiendo desde el árbol, cada vez menos.
export function owlAwake(o, hour) {
  const push = clamp((0.45 - (o.vf ?? 1)) / 0.4) * 1.3 + (o.kidsHungry ? 0.5 : 0);
  return hour < 12 ? hour < 4.9 + own(o, 1) * 0.9 + push : hour >= 19.2 + own(o, 2) * 0.9 - push;
}
export function owlWant(grid, rng, o, env) {
  const m = mindOfC(o), cry = cryOf(grid, o, env.tick), S = {}, add = {}, pal = mateOf(o), with_ = {};
  o.kidsHungry = cry > 0.25;
  if (cry > 0.15) add.Hunt = cry * (0.8 + m.social * 0.4);
  if (o.young) S.Beg = begs(o, env.tick);
  else if (!pal) { if (o.sex === 'M') S.Call = 0.3 + m.social * 0.25 + m.bold * 0.1; else { const q = suitor(grid, o, env.tick); if (q) { with_.Court = q; S.Court = 0.65; } } }
  const want = decide(o, env.tick, rng, { can: ['Hunt', 'Rest', 'Explore', 'Groom', 'Call', 'Court', 'Beg'], prey: 1, huntBelow: 0.97, extra: S, add });
  return [want, with_[want]];
}
export function owlThought(c) {
  if (c.young && c.nest || c.prey || c.preyE || c.s === 'eat' || c.s === 'quarter') return '';
  switch (c.want) {
    case 'Call': return 'Ululo desde mi árbol. Si hay una sola por ahí, me va a oír.';
    case 'Court': return 'Ese que ulula me gusta. Voy a ver su árbol.';
    case 'Beg': return 'Ya vuelo, pero los ratones se me escapan. Que me traigan algo.';
    case 'Rest': return (c.vf ?? 0) > 0.8 ? 'Panza llena. Me quedo quieto y escucho.'.replace('quieto', c.sex === 'F' ? 'quieta' : 'quieto') : '';
    default: return '';
  }
}

// ---- el buitre ----
// Hasta la v793 salían y volvían a la misma hora, empollaba solo la hembra y ponían todas el mismo día. Ahora:
// · Cada uno espera que el aire se caliente a su manera: el que tiene hambre sale antes, y el sociable se larga cuando ve salir a otros.
// · Los dos empollan por igual y se turnan. El que no encuentra carne vuelve a planear donde alguna vez encontró; los jóvenes andan más de acá para allá y los viejos repiten
//   sus lugares (newsroom.ucla.edu/releases/vultures-age-get-set-in-ways-fewer-friends-like-people).
export const vultureFlies = (o, env) => { const push = clamp((0.4 - (o.vf ?? 1)) / 0.4); return env.hour >= 8 + own(o, 1) * 1.4 - push && env.hour < 16.9 + own(o, 2) * 1.5 + push * 0.5 && (!env.wet || push > 0.6); };
export function vultureWant(grid, rng, o, env, prey, tick) {
  const m = mindOfC(o), vf = o.vf ?? 1, out = vultureFlies(o, env), pal = mateOf(o), nest = clutchOf(o), cry = cryOf(grid, o, tick), S = {}, add = { Rest: 0.12 + vf * 0.2 };
  o.kidsHungry = cry > 0.25;
  if (cry > 0.15) add[prey ? 'Hunt' : 'Explore'] = cry * (0.75 + m.social * 0.4);
  if (vf < 0.9) { const k = prey ? 'Hunt' : 'Explore'; add[k] = (add[k] ?? 0) + (0.9 - vf) * 1.3; }
  if (o.s === 'nest' && vf < 0.95) { let n = 0; for (const v of allOf(grid, 'vulture')) if (v !== o && (v.s === 'soar' || v.s === 'climb' || v.s === 'down') && Math.hypot(v.x - o.x, v.y - o.y) < 40) n++; add.Explore = (add.Explore ?? 0) + Math.min(3, n) * m.social * 0.1; }   // si salen los otros, por algo será
  add.Explore = (add.Explore ?? 0) + clamp((tick - (o.sat ?? tick)) / (DAY * 0.4)) * (0.1 + m.active * 0.3);
  if (nest && !o.young) S.Brood = pal?.sit ? clamp((tick - (pal.sitAt ?? tick)) / (DAY * 0.3)) * 0.8 * clamp(vf * 1.3) : 0.75 + clamp((nest.eggs.cool ?? 0) / (KIN.vulture.chill * DAY)) * 0.8 - (vf < 0.25 ? 0.5 : 0);
  if (!pal && !o.young && out) S.Court = 0.28 + m.social * 0.2;
  if (o.young) S.Beg = begs(o, tick);
  return decide(o, tick, rng, {
    can: out ? ['Hunt', 'Explore', 'Rest', 'Sleep', 'Groom', 'Brood', 'Court', 'Beg'] : ['Rest', 'Sleep', 'Groom', 'Brood', 'Beg'], prey: prey && out ? 1 : 0, huntBelow: 0.92,
    night: env.hour >= 18.5 || env.hour < 6.5, extra: S, add, scale: { Explore: 0.6 },
  });
}
export function vultureThought(c) {
  if (c.young && c.nest || c.s === 'eat' || c.s === 'wait' || c.s === 'down') return '';
  if (c.sit) return 'Un huevo solo, y es todo para nosotros. Me quedo hasta que me releve.';
  switch (c.want) {
    case 'Beg': return 'Todavía no encuentro carne por mi cuenta. Espero acá a que vuelvan con el buche lleno.';
    case 'Court': return 'Planeo bien pegado a la que me guste, a ver si me sigue.'.replace('la que', c.sex === 'F' ? 'el que' : 'la que');
    case 'Explore': return c.rich ? 'Me acuerdo de un lugar donde una vez hubo mucho para comer.' : '';
    case 'Rest': return (c.vf ?? 0) > 0.8 ? 'Con el buche lleno puedo pasar días sin moverme.' : '';
    default: return '';
  }
}

export function eagleThought(c) {
  if (c.young && c.nest || c.prey || c.s === 'eat') return '';
  if (c.want === 'Beg') return 'Ya vuelo, pero casi no cazo nada. Que me traigan algo.';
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
export function raptorLife(c, times) {
  const out = [], n = (c.spots?.length ?? 0) / 4;
  if (n) out.push(`Conoce ${times(n, 'un buen lugar', 'buenos lugares')} para cazar`);
  if (mateOf(c)) out.push(c.sex === 'F' ? c.k === 'owl' ? 'Eligió a su pareja por cómo ululaba' : 'Eligió a su pareja viéndola volar' : 'Tiene pareja: lo eligió ella');
  return out;
}
