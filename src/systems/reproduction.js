import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { spawnAnimal, lifeStage } from '../entities/spawn.js';
import { inherit } from './genetics.js';
import { teachYoung } from '../ai/mind.js';
import { assignHome } from '../world/village.js';
import { KIND as WARREN, residents } from '../world/warren.js';
import { seasonIndex } from '../world/seasons.js';
import { TERRITORY, zoneTaken } from '../ai/territory.js';

// No hay topes por especie ni cuentas de la isla: ningún animal sabe cuántos hay. Los frena lo que viven ellos: la
// comida que encuentran (con hambre no entran en celo), el lugar en su madriguera, las marcas de otros en su zona y los
// cazadores.

// ¿Puede este animal aparearse ahora? Adulto, sano, comido, sin embarazo ni descanso, y con lugar para criar.
export function canBreed(w, e, tick) {
  if (!w.has(e, 'Health') || w.has(e, 'Pregnancy') || lifeStage(w, e) !== 'adult') return false;
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (SPECIES[w.get(e, 'Species').id].breedFed ?? 0.6) || n.energy < 0.3) return false;   // ratones y conejos crían sin estar llenos
  if ((w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (!inSeason(SPECIES[w.get(e, 'Species').id], w.get(e, 'Needs'), tick)) return false;   // los que tienen su época de celo (y el ratón en invierno)
  if (crowded(w, e, tick) || smellsCrowd(w, e, tick)) return false;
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


// ¿Viene comiendo bien estos días? (su cuerpo lo sabe: no cuenta presas, siente si está fuerte para criar)
export const wellFed = (n, sp) => (n?.cond ?? n?.hunger ?? 1) >= (sp?.condNeeded ?? 0);
// ¿Es su época? Los que tienen época de celo, solo en ella; el ratón de campo, en invierno solo si viene bien comido.
export const inSeason = (sp, n, tick) => (!sp.mateSeasons || sp.mateSeasons.includes(seasonIndex(tick))) &&
  !(sp.winterFed && seasonIndex(tick) === 3 && (n?.hunger ?? 1) < sp.winterFed);
// En celo: hembra adulta, sana, comida y descansada, en su época (lo que dice su olor; ai/smell.js).
export function inHeat(w, e, tick) {
  if (w.get(e, 'Sex')?.sex !== 'F' || w.has(e, 'Pregnancy') || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (smellsCrowd(w, e, tick)) return false;
  return inSeason(sp, n, tick) && (!sp.condNeeded || wellFed(n, sp));
}
// Ratonas: si alrededor de ella huele a muchas otras hembras, su cuerpo no entra en celo. En los ratones de verdad, el olor
// de la orina de muchas hembras juntas frena el celo y atrasa a las jóvenes (efecto Lee-Boot). No las cuenta: las huele.
const CROWD_NOSE = { mouse: { r: 3, n: 4 } };
export function smellsCrowd(w, e, tick) {
  const id = w.get(e, 'Species').id, S = CROWD_NOSE[id], b = w.get(e, 'Brain');
  if (!S || !b || w.get(e, 'Sex')?.sex !== 'F') return false;
  if (b.crowdNose && tick >= b.crowdNose.at && tick - b.crowdNose.at < 240) return b.crowdNose.v;   // lo vuelve a oler de a ratos
  const p = w.get(e, 'Position');
  let k = 0;
  for (const o of w.query('Species', 'Position', 'Sex', 'Health')) {
    if (o === e || w.get(o, 'Species').id !== id || w.get(o, 'Sex').sex !== 'F' || w.has(o, 'Carcass') || lifeStage(w, o) !== 'adult') continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) < S.r && Math.abs(q.y - p.y) < S.r && Math.hypot(q.x - p.x, q.y - p.y) < S.r) k++;
  }
  b.crowdNose = { at: tick, v: k >= S.n };
  return b.crowdNose.v;
}
// En celo (el macho): adulto, sano, comido y descansado, en su época. Lo siente su cuerpo: sale a buscar hembra.
export function rutting(w, e, tick) {
  if (w.get(e, 'Sex')?.sex !== 'M' || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  return inSeason(sp, n, tick) && (!sp.condNeeded || wellFed(n, sp));
}
// ¿Le falta lugar para criar? Lo sabe por lo que vive, no por una cuenta:
// · conejos y ratones: si en su madriguera no hay lugar para la cría (vive ahí: lo ve). Si no da abasto, primero cava otra.
// · los que marcan su zona (zorro, lobo, oso): si en su zona huele muchas marcas ajenas y viene comiendo poco, no cría.
// · los demás (y los aldeanos, que necesitan una cama): los frena la comida que encuentran.
export function crowded(w, e, tick = 0) {
  const id = w.get(e, 'Species').id, b = w.get(e, 'Brain');
  const home = WARREN[id] ? b?.warren : null;
  if (home != null) {
    const r = residents(w, home, tick).home;                           // la coneja pare en una cueva aparte (la gazapera): los gazapos y
    const n = id === 'rabbit' ? r.filter(o => lifeStage(w, o) === 'adult').length : r.length;   // los jóvenes no le quitan lugar a la madriguera
    return n > WARREN[id].crowd + 1;
  }
  if (TERRITORY[id] && b && !w.has(e, 'Livestock')) return zoneTaken(b, id, tick) && (w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1) < 0.8;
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
  for (const egg of [...w.query('Egg')]) {
    const g = w.get(egg, 'Egg');
    if (!g.fertile) { if (tick - g.laidAt > 4 * TICKS_PER_DAY) w.destroy(egg); continue; }     // se echa a perder
    if (tick < g.hatchAt) continue;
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
  const { w, rng, grid, tick } = ctx;
  for (const mom of [...w.query('Pregnancy')]) {
    const preg = w.get(mom, 'Pregnancy');
    if (!w.has(mom, 'Health')) { w.remove(mom, 'Pregnancy'); continue; }        // murió preñada
    if (tick < preg.dueAt) continue;
    const id = w.get(mom, 'Species').id, sp = SPECIES[id], p = w.get(mom, 'Position');
    let n = sp.litter[0] + Math.floor(rng() * (sp.litter[1] - sp.litter[0] + 1));
    if (rng() < sp.twinChance) n++;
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
