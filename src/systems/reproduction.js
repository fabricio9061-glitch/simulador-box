import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { spawnAnimal, lifeStage } from '../entities/spawn.js';
import { inherit } from './genetics.js';
import { assignHome } from '../world/village.js';

// ¿Puede este animal aparearse ahora? Adulto, sano, comido, sin embarazo ni descanso, y sin sobrepoblación.
export function canBreed(w, e, tick) {
  if (!w.has(e, 'Health') || w.has(e, 'Pregnancy') || lifeStage(w, e) !== 'adult') return false;
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < 0.6 || n.energy < 0.3) return false;
  if ((w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (crowded(w, e)) return false;
  if (sp0(w, e).maxPop && population(w, w.get(e, 'Species').id, tick) >= sp0(w, e).maxPop) return false;   // tope de la isla
  const sp = SPECIES[w.get(e, 'Species').id];
  return !sp.preyNeeded || preyAround(w, e, 25) >= sp.preyNeeded;   // los depredadores no crían si escasea la presa
}

const sp0 = (w, e) => SPECIES[w.get(e, 'Species').id];
// Cuántos vivos hay de cada especie (se cuenta una vez por tick).
let popCache = { tick: -1, w: null, n: {} };
export function population(w, id, tick) {
  if (popCache.tick !== tick || popCache.w !== w) {
    const n = {};
    for (const e of w.query('Species', 'Health')) { const s = w.get(e, 'Species').id; n[s] = (n[s] ?? 0) + 1; }
    popCache = { tick, w, n };
  }
  return popCache.n[id] ?? 0;
}

function preyAround(w, e, r) {
  const prey = SPECIES[w.get(e, 'Species').id].prey ?? [], p = w.get(e, 'Position');
  let n = 0;
  for (const o of w.query('Species', 'Health')) {
    if (!prey.includes(w.get(o, 'Species').id)) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) < r && Math.abs(q.y - p.y) < r) n++;
  }
  return n;
}

// Capacidad de carga: demasiados de la misma especie cerca = no se reproducen.
export function crowded(w, e) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id], p = w.get(e, 'Position');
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

// Partos: al cumplirse la gestación nacen las crías junto a la madre, con genes de ambos padres.
export function reproductionSystem(ctx, stats) {
  const { w, rng, grid, tick } = ctx;
  for (const mom of [...w.query('Pregnancy')]) {
    const preg = w.get(mom, 'Pregnancy');
    if (!w.has(mom, 'Health')) { w.remove(mom, 'Pregnancy'); continue; }        // murió preñada
    if (tick < preg.dueAt) continue;
    const id = w.get(mom, 'Species').id, sp = SPECIES[id], p = w.get(mom, 'Position');
    let n = sp.litter[0] + Math.floor(rng() * (sp.litter[1] - sp.litter[0] + 1));
    if (rng() < sp.twinChance) n++;
    for (let i = 0; i < n; i++) {
      const x = Math.floor(p.x), y = Math.floor(p.y);                       // nace junto a la madre, nunca al otro lado del agua
      const baby = spawnAnimal(w, rng, id, x, y, { ageFrac: 0, genes: inherit(w.get(mom, 'Genes'), preg.father, sp, rng), mother: mom });
      w.get(baby, 'Family').father = preg.fatherId ?? null;
      if (w.has(mom, 'Livestock')) w.add(baby, 'Livestock', { milk: 0, led: false });   // nace en el corral
      const home = w.get(mom, 'Home');
      if (home) assignHome(w, { huts: [], storage: home.storage }, baby, home.hut);   // vive en la choza de su madre
      stats.births[id] = (stats.births[id] ?? 0) + 1;
    }
    w.get(mom, 'Family').children += n;
    if (w.has(preg.fatherId, 'Family')) w.get(preg.fatherId, 'Family').children += n;
    w.get(mom, 'Needs').hunger = Math.max(0, w.get(mom, 'Needs').hunger - 0.2);
    w.remove(mom, 'Pregnancy');
    rest(w, mom, tick, sp.gestationDays * sp.restAfterBirth);                                      // descanso tras el parto
  }
}
