import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { spawnAnimal, lifeStage } from '../entities/spawn.js';
import { inherit } from './genetics.js';
import { teachYoung } from '../ai/mind.js';
import { assignHome } from '../world/village.js';
import { KIND as WARREN, residents } from '../world/warren.js';
import { seasonIndex } from '../world/seasons.js';

// Cantidad de fauna: los topes de cada especie están pensados para el mapa mediano; se multiplican por el tamaño
// del mapa y por lo que elija el jugador (poca, normal, mucha).
export const FAUNA = { mul: 1 };
export const popCap = sp => sp.maxPop ? Math.max(sp.apex ? 4 : 6, Math.round(sp.maxPop * (sp.apex ? 0.6 : 1) * FAUNA.mul)) : Infinity;   // superpredadores: menos (pirámide trófica), pero siempre 2 parejas   // siempre lugar para 2 parejas y crías

// ¿Puede este animal aparearse ahora? Adulto, sano, comido, sin embarazo ni descanso, y sin sobrepoblación.
export function canBreed(w, e, tick) {
  if (!w.has(e, 'Health') || w.has(e, 'Pregnancy') || lifeStage(w, e) !== 'adult') return false;
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (SPECIES[w.get(e, 'Species').id].breedFed ?? 0.6) || n.energy < 0.3) return false;   // ratones y conejos crían sin estar llenos
  if ((w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (SPECIES[w.get(e, 'Species').id].mateSeasons && !SPECIES[w.get(e, 'Species').id].mateSeasons.includes(seasonIndex(tick))) return false;   // los que tienen su época de celo
  if (crowded(w, e, tick)) return false;
  if (!w.has(e, 'Livestock') && wildCount(w, w.get(e, 'Species').id, tick) >= popCap(sp0(w, e))) return false;   // el ganado del corral no cuenta para el tope salvaje   // tope de la isla
  if (w.has(e, 'Person') && !roomForBaby(w, e, tick)) return false;      // aldeanos: sin casa ni cama libre, no hay bebé
  const sp = SPECIES[w.get(e, 'Species').id];
  return !sp.condNeeded || wellFed(n, sp);                             // los cazadores crían si vienen comiendo bien (si escasea la presa, no)
}

// Un aldeano solo tiene hijos si vive en una choza (no en el campamento) y en la aldea sobra una cama
// para cada persona, contando a los niños y a los bebés que vienen en camino.
let bedCache = { tick: -1, w: null, free: [] };
export function roomForBaby(w, e, tick) {
  const home = w.get(e, 'Home'), hut = home?.hut;
  if (hut == null || !w.has(hut, 'Structure')) return false;
  if (bedCache.tick !== tick || bedCache.w !== w) {                // camas libres de cada aldea
    const free = [];
    for (const h of w.query('Structure')) { const s = w.get(h, 'Structure'); if (s.kind === 'hut') free[s.village ?? 0] = (free[s.village ?? 0] ?? 0) + (s.beds ?? 0); }
    for (const p of w.query('Person', 'Health')) { const k = w.get(p, 'Home')?.village ?? 0; free[k] = (free[k] ?? 0) - (w.has(p, 'Pregnancy') ? 2 : 1); }
    bedCache = { tick, w, free };
  }
  return (bedCache.free[home.village ?? 0] ?? 0) > 0;
}

const sp0 = (w, e) => SPECIES[w.get(e, 'Species').id];
// Cuántos vivos hay de cada especie (se cuenta una vez por tick).
let popCache = { tick: -1, w: null, n: {} };
let wildCache = { tick: -1, w: null, n: {} };
export function wildCount(w, id, tick) {
  if (wildCache.tick !== tick || wildCache.w !== w) {
    const n = {};
    for (const e of w.query('Species', 'Health')) if (!w.has(e, 'Livestock')) { const s = w.get(e, 'Species').id; n[s] = (n[s] ?? 0) + 1; }
    wildCache = { tick, w, n };
  }
  return wildCache.n[id] ?? 0;
}
export function population(w, id, tick) {
  if (popCache.tick !== tick || popCache.w !== w) {
    const n = {};
    for (const e of w.query('Species', 'Health')) { const s = w.get(e, 'Species').id; n[s] = (n[s] ?? 0) + 1; }
    popCache = { tick, w, n };
  }
  return popCache.n[id] ?? 0;
}


// Capacidad de carga: demasiados de la misma especie cerca = no se reproducen.
// ¿Viene comiendo bien estos días? (su cuerpo lo sabe: no cuenta presas, siente si está fuerte para criar)
export const wellFed = (n, sp) => (n?.cond ?? n?.hunger ?? 1) >= (sp?.condNeeded ?? 0);
// En celo: hembra adulta, sana, comida y descansada, en su época (lo que dice su olor; ai/smell.js).
export function inHeat(w, e, tick) {
  if (w.get(e, 'Sex')?.sex !== 'F' || w.has(e, 'Pregnancy') || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  return (!sp.mateSeasons || sp.mateSeasons.includes(seasonIndex(tick))) && (!sp.condNeeded || wellFed(n, sp));
}
// En celo (el macho): adulto, sano, comido y descansado, en su época. Lo siente su cuerpo: sale a buscar hembra.
export function rutting(w, e, tick) {
  if (w.get(e, 'Sex')?.sex !== 'M' || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  return (!sp.mateSeasons || sp.mateSeasons.includes(seasonIndex(tick))) && (!sp.condNeeded || wellFed(n, sp));
}
export function crowded(w, e, tick = 0) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id], p = w.get(e, 'Position');
  const home = WARREN[id] ? w.get(e, 'Brain')?.warren : null;             // conejos y ratones: lo que cuenta es si en su madriguera hay lugar para la cría
  if (home != null) return residents(w, home, tick).home.length > WARREN[id].crowd + 1;   // (si no da abasto, primero se cava otra)
  let n = 0;
  for (const o of w.query('Species', 'Health')) {
    if (w.get(o, 'Species').id !== id) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) < sp.crowdRadius && Math.abs(q.y - p.y) < sp.crowdRadius && ++n >= sp.crowdCap) return true;
  }
  return false;
}

export function rest(w, e, tick, days) {
  const b = w.get(e, 'Breeding') ?? w.add(e, 'Breeding', { restUntil: 0 });
  b.restUntil = Math.max(b.restUntil, tick + days * TICKS_PER_DAY);
}

export function conceive(w, mom, dad, tick) {
  const sp = SPECIES[w.get(mom, 'Species').id];
  w.add(mom, 'Pregnancy', { since: tick, dueAt: tick + sp.gestationDays * TICKS_PER_DAY, father: { ...w.get(dad, 'Genes') }, fatherId: dad });
}

// Huevo: entidad quieta en el nido. Fecundado, eclosiona a los hatchDays; si no, solo sirve de comida.
export function layEgg(w, mom, tick, fertile, genes = null, father = null, k = 0) {
  const p = w.get(mom, 'Position'), sp = SPECIES[w.get(mom, 'Species').id], egg = w.create();
  w.add(egg, 'Position', { x: Math.floor(p.x) + 0.3 + (k % 3) * 0.2, y: Math.floor(p.y) + 0.55 + (k % 2) * 0.12, face: 1 });
  w.add(egg, 'Egg', { fertile, laidAt: tick, hatchAt: tick + sp.hatchDays * TICKS_PER_DAY, genes, mother: mom, father, species: w.get(mom, 'Species').id,
    penned: w.has(mom, 'Livestock') });
  return egg;
}

// Eclosión: del huevo fecundado sale un pollito junto al nido (si estaba en el corral, ya es de la aldea).
export function hatchSystem(ctx, stats) {
  const { w, rng, tick } = ctx;
  if (tick % 20) return;
  const born = {};
  for (const egg of [...w.query('Egg')]) {
    const g = w.get(egg, 'Egg');
    if (!g.fertile) { if (tick - g.laidAt > 4 * TICKS_PER_DAY) w.destroy(egg); continue; }     // se echa a perder
    if (tick < g.hatchAt) continue;
    if (!g.penned && wildCount(w, g.species, tick) + (born[g.species] ?? 0) >= popCap(SPECIES[g.species])) { w.destroy(egg); continue; }   // isla llena: no nace
    born[g.species] = (born[g.species] ?? 0) + 1;
    const p = w.get(egg, 'Position');
    const chick = spawnAnimal(w, rng, g.species, Math.floor(p.x), Math.floor(p.y), { ageFrac: 0, genes: g.genes, mother: w.has(g.mother, 'Health') ? g.mother : null });
    if (w.has(g.mother, 'Brain')) teachYoung(w.get(g.mother, 'Brain'), w.get(chick, 'Brain'), tick);
    w.get(chick, 'Family').father = g.father ?? null;
    if (g.penned) w.add(chick, 'Livestock', { milk: 0, led: false });
    if (w.has(g.mother, 'Family')) w.get(g.mother, 'Family').children++;
    stats.births[g.species] = (stats.births[g.species] ?? 0) + 1;
    w.destroy(egg);
  }
}

// Partos: al cumplirse la gestación nacen las crías junto a la madre, con genes de ambos padres.
export function reproductionSystem(ctx, stats) {
  const { w, rng, grid, tick } = ctx, bornNow = {};
  for (const mom of [...w.query('Pregnancy')]) {
    const preg = w.get(mom, 'Pregnancy');
    if (!w.has(mom, 'Health')) { w.remove(mom, 'Pregnancy'); continue; }        // murió preñada
    if (tick < preg.dueAt) continue;
    const id = w.get(mom, 'Species').id, sp = SPECIES[id], p = w.get(mom, 'Position');
    let n = sp.litter[0] + Math.floor(rng() * (sp.litter[1] - sp.litter[0] + 1));
    if (rng() < sp.twinChance) n++;
    if (!w.has(mom, 'Livestock') && sp.maxPop) n = Math.min(n, Math.max(0, popCap(sp) - wildCount(w, id, tick) - (bornNow[id] ?? 0)));   // sin pasarse del tope
    bornNow[id] = (bornNow[id] ?? 0) + n;
    if (sp.eggs) {                                                           // las aves ponen huevos fecundados en un nido
      for (let i = 0; i < n; i++) layEgg(w, mom, tick, true, inherit(w.get(mom, 'Genes'), preg.father, sp, rng), preg.fatherId, i);
      w.remove(mom, 'Pregnancy'); rest(w, mom, tick, sp.gestationDays * sp.restAfterBirth);
      continue;
    }
    for (let i = 0; i < n; i++) {
      const x = Math.floor(p.x), y = Math.floor(p.y);                       // nace junto a la madre, nunca al otro lado del agua
      const baby = spawnAnimal(w, rng, id, x, y, { ageFrac: 0, genes: inherit(w.get(mom, 'Genes'), preg.father, sp, rng), mother: mom });
      if (id !== 'human') teachYoung(w.get(mom, 'Brain'), w.get(baby, 'Brain'), tick);   // nace sabiendo lo que sabe la madre
      w.get(baby, 'Family').father = preg.fatherId ?? null;
      if (w.has(mom, 'Livestock')) w.add(baby, 'Livestock', { milk: 0, led: false });   // nace en el corral
      const home = w.get(mom, 'Home');
      if (home) assignHome(w, { huts: [], storage: home.storage, id: home.village ?? 0 }, baby, home.hut);   // vive en la choza de su madre
      stats.births[id] = (stats.births[id] ?? 0) + 1;
    }
    w.get(mom, 'Family').children += n;
    if (w.has(preg.fatherId, 'Family')) w.get(preg.fatherId, 'Family').children += n;
    w.get(mom, 'Needs').hunger = Math.max(0, w.get(mom, 'Needs').hunger - 0.2);
    w.remove(mom, 'Pregnancy');
    rest(w, mom, tick, sp.gestationDays * sp.restAfterBirth);                                      // descanso tras el parto
  }
}
