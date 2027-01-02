import { kidRoom } from '../world/home-room.js?v=930';
import { isSnake } from '../data/snake-kinds.js';
import { PIP, OUT } from '../world/hatching.js';
import { leads } from '../ai/meerkats.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { spawnAnimal, lifeStage } from '../entities/spawn.js';
import { opinion } from '../world/social.js';
import { good, luckOf } from '../world/luck.js';
import { inherit } from './genetics.js';
import { breedBlock, stressedMother } from '../ai/vitality.js';
import { radGenes, lost, sterile } from '../world/mutants.js?v=930';
import { teachYoung, mindOf } from '../ai/mind.js';
import { assignHome } from '../world/village.js';
import { KIND as WARREN, residents, burrowOf } from '../world/warren.js';
import { YEAR, PHASE_DAYS, yearOf, phaseOf } from '../core/calendar.js?v=930';
import { TERRITORY, NEST_ZONE, zoneTaken, nestTaken, firstBreeder, underVixen } from '../ai/territory.js';
import { offspring } from '../data/cerdoli.js';
import { keepMix, mixOf, neanderPart } from '../world/neander-ties.js?v=930';
import { isAlien } from '../data/races.js?v=930';
import { cradleConceive, freeCradle } from '../world/alien-folk.js?v=930';
import { laborTick, birthOf } from '../world/birth.js';
import { spoil, count } from '../world/egg-fate.js';
import { coldTile } from '../world/bug-cold.js';

// No hay topes por especie ni cuentas de la isla: ningún animal sabe cuántos hay. Los frena lo que viven ellos: la
// comida que encuentran (con hambre no entran en celo), el lugar en su madriguera, las marcas de otros en su zona y los
// cazadores.

// ¿Puede este animal aparearse ahora? Adulto, sano, comido, sin embarazo ni descanso, y con lugar para criar.
export function canBreed(w, e, tick) {
  if (!w.has(e, 'Health') || w.has(e, 'Pregnancy') || SPECIES[w.get(e, 'Species').id].mutant || SPECIES[w.get(e, 'Species').id].legend || lifeStage(w, e) !== 'adult') return false;
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (SPECIES[w.get(e, 'Species').id].breedFed ?? 0.6) || n.energy < 0.3) return false;   // ratones y conejos crían sin estar llenos
  if ((w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (w.has(e, 'Vital') && breedBlock(w, e)) return false;            // estrés de días, enfermo, muy rengo o vieja (ai/vitality.js)
  if (!inSeason(SPECIES[w.get(e, 'Species').id], tick, n)) return false;   // los que tienen su época de celo
  if (sterile(h, e)) return false;                                     // le quedó de la radiación
  if (underVixen(w, e) || crowded(w, e, tick)) return false;           // la zorra que vive en la zona de otra más vieja no cría
  if (w.get(e, 'Species').id === 'meerkat' && w.get(e, 'Sex')?.sex === 'F' && !leads(w, e)) return false;   // en el grupo cría una sola: la que manda
  if (SPECIES[w.get(e, 'Species').id].eggs && !w.has(e, 'Livestock') && broody(w, e)) return false;   // la gallina que empolla o cuida pollitos chicos no vuelve a poner
  if (isAlien(w, e) && freeCradle(w, null, w.get(e, 'Home')?.village) == null) return false;   // sin una cuna libre, no
  if (w.has(e, 'Person') && !roomForBaby(w, e, tick)) return false;      // aldeanos: sin casa ni cama libre, no hay bebé
  const sp = SPECIES[w.get(e, 'Species').id];
  return !sp.condNeeded || wellFed(n, sp);                             // los cazadores crían si vienen comiendo bien (si escasea la presa, no)
}

// Las ganas de estar con su pareja crecen con los días que pasan sin un rato juntos, más en el cariñoso y según lo que siente por ella o por él.
// Sin esto el trabajo les ganaba siempre de día y el sueño de noche (v754): en 12 días, seis pueblos no tuvieron ni un chico.
export function longing(w, e, tick) {
  const b = w.get(e, 'Breeding') ?? w.add(e, 'Breeding', { restUntil: 0 }), o = w.get(e, 'Family')?.partner;
  const since = Math.max(b.restUntil, b.alone ??= tick), kind = mindOf(w, e).social ?? 0.5;
  return Math.max(0, Math.min(1, (tick - since) / TICKS_PER_DAY)) * Math.max(0, 0.25 + 0.5 * kind + (o != null ? 0.25 * opinion(w, e, o) : 0));
}

// Un rato para la pareja en su cama: al acostarse, o a la mañana, cuando se despierta el primero (las dos horas en que más pasa de verdad). Si los dos pueden y a los dos
// les dan ganas, buscan un hijo. Al que recién se durmió agotado no se lo despierta. Antes solo valía si se acostaban casi a la vez: con horarios distintos, no pasaba nunca.
export function inBed({ w, tick, rng }, e) {
  const o = w.get(e, 'Family')?.partner; if (o == null || !w.has(o, 'Health') || w.get(o, 'Family')?.partner !== e) return;
  const j = w.get(o, 'Brain')?.job, mine = w.get(e, 'Home')?.hut;
  if (j?.type !== 'Rest' || !w.get(o, 'Brain').inside || mine == null || w.get(o, 'Home')?.hut !== mine) return;   // no está en la cama
  if (!(tick - (j.bedAt ?? -1e9) < TICKS_PER_DAY / 16) && (w.get(o, 'Needs').sleep ?? 1) < 0.5) return;             // hace rato que duerme y le falta mucho
  if (!canBreed(w, e, tick) || !canBreed(w, o, tick) || rng() > longing(w, e, tick) || rng() > longing(w, o, tick)) return;
  const [f, m] = w.get(e, 'Sex').sex === 'F' ? [e, o] : [o, e]; if (w.get(m, 'Sex').sex !== 'M') return;
  if (rng() < good(luckOf(w, f) || luckOf(w, m), (w.get(e, 'Genes').fertility + w.get(o, 'Genes').fertility) / 2)) conceive(w, f, m, tick);
  rest(w, m, tick, 1); rest(w, f, tick, 0.5);
}

// Para tener un hijo hace falta una casa (no el campamento) con lugar: en la choza entran dos hijos, en la de madera cuatro y en la de piedra seis (world/home-room.js).
// Antes pedía una cama de sobra en todo el pueblo, y los pueblos hacen las justas: en un año entero, con 24 parejas por isla, no nació nadie. Lo que frena es la comida.
let bedCache = { tick: -1, w: null, free: [] };
export function roomForBaby(w, e, tick) {
  const home = w.get(e, 'Home'), hut = home?.hut;
  if (hut == null || !w.has(hut, 'Structure')) return false;
  if (bedCache.tick !== tick || bedCache.w !== w) {                // camas libres de cada aldea
    const free = [];
    for (const h of w.query('Structure')) { const s = w.get(h, 'Structure'); if (s.kind === 'hut') free[s.village ?? 0] = (free[s.village ?? 0] ?? 0) + (s.hall ? Math.min(s.beds ?? 0, s.owners?.length ?? 0) : s.beds ?? 0); }
    for (const p of w.query('Person', 'Health')) { const k = w.get(p, 'Home')?.village ?? 0; free[k] = (free[k] ?? 0) - (w.has(p, 'Pregnancy') ? 2 : 1); }
    bedCache = { tick, w, free };
  }
  if ((bedCache.free[home.village ?? 0] ?? 0) > 0) return true;
  let kids = 0; for (const p of w.query('Person', 'Home', 'Health')) if (w.get(p, 'Home').hut === hut) kids += (lifeStage(w, p) === 'young' ? 1 : 0) + (w.has(p, 'Pregnancy') ? 1 : 0);
  return kids < kidRoom(w.get(hut, 'Structure'));
}


// ¿Viene comiendo bien estos días? (su cuerpo lo sabe: no cuenta presas, siente si está fuerte para criar)
export const wellFed = (n, sp) => (n?.cond ?? n?.hunger ?? 1) >= (sp?.condNeeded ?? 0);
// ¿Es su época? Los que tienen época de celo, solo en ella.
export const inSeason = (sp, tick, n = null) => !sp.mateSeasons || sp.mateSeasons.includes(phaseOf(tick)) || (sp.offFed != null && (n?.cond ?? 0) > sp.offFed);
// En celo: hembra adulta, sana, comida y descansada, en su época (lo que dice su olor; ai/smell.js).
export function inHeat(w, e, tick) {
  if (w.get(e, 'Sex')?.sex !== 'F' || w.has(e, 'Pregnancy') || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  if (underVixen(w, e)) return false;
  if (NEST_ZONE[w.get(e, 'Species').id] && crowded(w, e, tick)) return false;   // la ratona sin lugar para su nido no entra en celo
  return inSeason(sp, tick, n) && (!sp.condNeeded || wellFed(n, sp));
}
// En celo (el macho): adulto, sano, comido y descansado, en su época. Lo siente su cuerpo: sale a buscar hembra.
export function rutting(w, e, tick) {
  if (SPECIES[w.get(e, 'Species').id].mutant || SPECIES[w.get(e, 'Species').id].legend) return false;
  if (w.get(e, 'Sex')?.sex !== 'M' || !w.has(e, 'Health') || lifeStage(w, e) !== 'adult') return false;
  const sp = SPECIES[w.get(e, 'Species').id], h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (h.hp < h.max * 0.7 || n.hunger < (sp.breedFed ?? 0.6) || n.energy < 0.3 || (w.get(e, 'Breeding')?.restUntil ?? 0) > tick) return false;
  return inSeason(sp, tick, n) && (!sp.condNeeded || wellFed(n, sp));
}
// ¿Le falta lugar para criar? Lo sabe por lo que vive, no por una cuenta:
// · conejos y ratones: si en su madriguera no hay lugar para la cría (vive ahí: lo ve). Si no da abasto, primero cava otra.
//   La ratona, además, si junto a su cueva huele una y otra vez las marcas de otra ratona que cría: ahí no hay lugar para
//   otro nido (bien comida necesita menos lugar; ver ai/territory.js). Y si alrededor ya hay demasiados, tampoco (throng).
// · los que marcan su zona (zorro, lobo, oso): si en su zona huele muchas marcas ajenas y viene comiendo poco, no cría.
// · los demás (y los aldeanos, que necesitan una cama): los frena la comida que encuentran.
// La ratona que huele demasiados ratones grandes alrededor no entra en celo, tenga cueva o no, aunque sobre comida. Antes la que no tenía cueva
// criaba sin freno: con campos grandes la 777 llegaba a 421 ratones al día 20, y se comían la siembra entera de un pueblo.
const PACKED = 9, REACH = 7;                                                  // cuántos grandes tolera a esa distancia
function throng(w, e, b, tick) {
  if (w.get(e, 'Sex')?.sex !== 'F') return false;
  if (tick < (b.packedAt ?? 0)) return !!b.packed;                            // lo huele cada tanto, no en cada paso
  const p = w.get(e, 'Position'); let n = 0;
  for (const o of w.query('Species', 'Health', 'Position')) {
    if (o === e || w.get(o, 'Species').id !== 'mouse') continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) < REACH && Math.abs(q.y - p.y) < REACH && lifeStage(w, o) === 'adult') n++;
  }
  b.packedAt = tick + 200; b.packed = n >= PACKED;
  return b.packed;
}
export function crowded(w, e, tick = 0) {
  const id = w.get(e, 'Species').id, b = w.get(e, 'Brain');
  if (id === 'mouse' && b && throng(w, e, b, tick)) return true;
  const home = WARREN[id] ? b?.warren : null;
  if (home != null) {
    // Lo que llena la cueva son los grandes: la coneja pare en una cueva aparte (la cueva de cría), y la ratona puede quedar
    // preñada de nuevo apenas pare, con la camada todavía en el nido (como las de verdad). Las crías no le quitan lugar a otro nido.
    const n = residents(w, home, tick).home.filter(o => lifeStage(w, o) === 'adult').length;
    if (n > WARREN[id].crowd + 1) return true;
    const o = w.get(e, 'Sex')?.sex === 'F' ? burrowOf(home) : null;
    return !!o && nestTaken(b, o.x, o.y, id, tick, w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1, firstBreeder(w, e));
  }
  if (id === 'dog' || id === 'cat') {                                     // ya hay muchos de los suyos alrededor: no se los puede bancar el pueblo
    const p = w.get(e, 'Position'); let n = 0;
    for (const o of w.query('Species', 'Health', 'Position')) if (o !== e && w.get(o, 'Species').id === id) { const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) < 14 && Math.abs(q.y - p.y) < 14 && ++n >= 5) return true; }
    return false;
  }
  if (TERRITORY[id] && b && !w.has(e, 'Livestock')) return zoneTaken(b, id, tick) && (w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1) < 0.8;
  return false;
}

// La gallina silvestre clueca: tiene huevos para poner, un nido con huevos que empolla, o pollitos chicos que cuida
// (los ve a su lado: no pone de nuevo hasta que se las arreglan solos, unos 4 días).
export const CHICK_DAYS = 4;
export function eggsOf(w, mom) {
  const out = [];
  for (const g of w.query('Egg')) { const o = w.get(g, 'Egg'); if (o.mother === mom && o.brood && o.fertile) out.push(g); }
  return out;
}
export function broody(w, e) {
  const b = w.get(e, 'Brain');
  if (b?.clutch || b?.nest) return true;
  for (const o of w.query('Species', 'Family')) {                          // (sus pollitos: los miles de bichos tienen madre pero no Species)
    if (w.get(o, 'Family').mother !== e || !w.has(o, 'Health')) continue;
    if ((w.get(o, 'Age')?.ticks ?? 1e9) < CHICK_DAYS * TICKS_PER_DAY) return true;
  }
  return false;
}

export function rest(w, e, tick, days) {
  const b = w.get(e, 'Breeding') ?? w.add(e, 'Breeding', { restUntil: 0 });
  b.restUntil = Math.max(b.restUntil, tick + days * TICKS_PER_DAY);
}

export function conceive(w, mom, dad, tick) {
  if (isAlien(w, mom)) { cradleConceive(w, mom, dad, tick); return; }       // sus crías crecen en una cuna, a la vista
  const sp = SPECIES[w.get(mom, 'Species').id];
  // La osa: la cría tarda en empezar a crecer y nace en el último cuarto del año, en la osera.
  const due = sp.winterBirth ? yearOf(tick) * YEAR + (3 * PHASE_DAYS + sp.winterBirth * PHASE_DAYS / 6 + (mom % 5) * PHASE_DAYS / 30) * TICKS_PER_DAY : tick + sp.gestationDays * TICKS_PER_DAY;
  w.add(mom, 'Pregnancy', { since: tick, dueAt: due, father: { ...w.get(dad, 'Genes') }, fatherId: dad, dadKind: w.get(dad, 'Species').id, ...(neanderPart(w, dad) && { nea: neanderPart(w, dad) }), ...(w.has(dad, 'Person') && !neanderPart(w, dad) && neanderPart(w, mom) && { nea: 0 }) });
}

// Huevo: entidad quieta en el nido. Fecundado, eclosiona a los hatchDays; si no, solo sirve de comida.
export function layEgg(w, mom, tick, fertile, genes = null, father = null, k = 0, tight = false) {
  const p = w.get(mom, 'Position'), sp = SPECIES[w.get(mom, 'Species').id], egg = w.create();
  if (tight) w.add(egg, 'Position', { x: Math.floor(p.x) + 0.5 + ((k % 3) - 1) * 0.07, y: Math.floor(p.y) + 0.58 + (Math.floor(k / 3) % 3) * 0.03, face: 1 });   // amontonados bajo la gallina
  else w.add(egg, 'Position', { x: Math.floor(p.x) + 0.3 + (k % 3) * 0.2, y: Math.floor(p.y) + 0.55 + (k % 2) * 0.12, face: 1 });
  w.add(egg, 'Egg', { fertile, laidAt: tick, hatchAt: tick + sp.hatchDays * TICKS_PER_DAY, genes, mother: mom, father, species: w.get(mom, 'Species').id,
    penned: w.has(mom, 'Livestock') });
  return egg;
}

// No va a nacer: queda un tiempo en el nido, a la vista, y después se deshace.
function badEgg(g, why, tick, grid) { g.fertile = false; g.bad = why; g.laidAt = tick; if (grid) count(grid, why); }
// Eclosión: del huevo fecundado sale un pollito junto al nido (si estaba en el corral, ya es de la aldea).
export function hatchSystem(ctx, stats) {
  const { w, rng, tick } = ctx;
  if (tick % 20) return;
  for (const egg of [...w.query('Egg')]) {
    const g = w.get(egg, 'Egg');
    if (!g.fertile) { if (tick - g.laidAt > (g.bad ? g.bad === 'broken' ? 0.6 : 1.5 : 4) * TICKS_PER_DAY) w.destroy(egg); continue; }     // se echa a perder
    if (g.brood) {                                                       // en el nido de una gallina silvestre: crece solo con el calor de la madre encima
      const m = g.mother, mp = w.has(m, 'Health') ? w.get(m, 'Position') : null, ep = w.get(egg, 'Position');
      if (mp && Math.hypot(mp.x - ep.x, mp.y - ep.y) < 1) { g.dev = (g.dev ?? 0) + 20; g.cold = 0; if (rng() < 0.04 * 20 / (SPECIES[g.species].hatchDays * TICKS_PER_DAY * 0.8) * (0.5 + mindOf(w, m).nervous)) { badEgg(g, 'broken', tick, ctx.grid); continue; } }   // pisó uno al acomodarse
      else if ((g.cold = (g.cold ?? 0) + 20) > TICKS_PER_DAY * 0.5) { badEgg(g, 'rot', tick, ctx.grid); g.chill = true; continue; }   // abandonado medio día: se enfrió y ya no nace
      if (g.cold > 300) g.cc = (g.cc ?? 0) + 20;
      if ((g.dev ?? 0) < SPECIES[g.species].hatchDays * TICKS_PER_DAY * 0.8) continue;
    } else if (tick < g.hatchAt) continue;
    if (g.pip == null) { const bad = g.brood ? (g.cc ?? 0) / ((g.dev ?? 0) + (g.cc ?? 0) + 1) : ctx.grid && coldTile(ctx.grid, w.get(egg, 'Position').x, w.get(egg, 'Position').y) ? 0.9 : 0, why = spoil(rng, isSnake(g.species) ? 'snake' : 'chicken', bad); if (why) { badEgg(g, why, tick, ctx.grid); g.chill = why === 'rot' && bad > 0.2; continue; } }   // no todos nacen (world/egg-fate.js)
    g.pip ??= tick + egg * 37 % 7 * 40;                                                       // se raja: la cría la rompe desde adentro
    if (tick - g.pip < PIP) continue;
    const p = w.get(egg, 'Position');
    const chick = spawnAnimal(w, rng, g.species, Math.floor(p.x), Math.floor(p.y), { ageFrac: 0, genes: g.genes, mother: w.has(g.mother, 'Health') ? g.mother : null });
    if (w.has(g.mother, 'Brain')) teachYoung(w.get(g.mother, 'Brain'), w.get(chick, 'Brain'), tick);
    w.get(chick, 'Family').father = g.father ?? null;
    const q = w.get(chick, 'Position'), cb = w.get(chick, 'Brain'); q.x = p.x; q.y = p.y - 0.3; cb.nb = { at: tick, out: OUT[isSnake(g.species) ? 'snake' : 'chicken'], k: 0, face: 1, hid: 0, egg: isSnake(g.species) ? 'snake' : 'chicken' }; cb.nextThink = tick;
    if (g.penned) w.add(chick, 'Livestock', { milk: 0, led: false });
    if (w.has(g.mother, 'Family')) w.get(g.mother, 'Family').children++;
    stats.births[g.species] = (stats.births[g.species] ?? 0) + 1;
    w.destroy(egg);
  }
}

// Los genes de una cría: de los dos padres, más la secuela que le haya dejado la radiación (world/mutants.js).
function bear(w, mom, preg, sp, rng) {
  const g = w.get(mom, 'Genes');
  return radGenes(w.get(mom, 'Species').id, inherit(g, preg.father, sp, rng), g, preg.father, w.get(mom, 'Health'), w.get(preg.fatherId, 'Health'));
}
const atSea = (b, late) => b?.canoe != null || !!b?.job?.aboard || (b?.trip != null && late < TICKS_PER_DAY);   // (si no puede volver, nace en la costa de enfrente)
// Partos. Las que ponen huevos, al cumplirse la gestación; las demás paren de a una cría, apartadas y con esfuerzo (world/birth.js).
export function reproductionSystem(ctx, stats) {
  const { w, rng, tick } = ctx;
  for (const mom of [...w.query('Pregnancy')]) {
    const preg = w.get(mom, 'Pregnancy');
    if (!w.has(mom, 'Health')) { w.remove(mom, 'Pregnancy'); continue; }        // murió preñada
    const id = w.get(mom, 'Species').id, sp = SPECIES[id], live = !sp.eggs && !sp.eggLayer;
    if (tick < preg.dueAt - (live ? birthOf(id).lead : 0)) continue;
    if (w.has(mom, 'Person') && atSea(w.get(mom, 'Brain'), tick - preg.dueAt)) continue;       // en un bote, o del otro lado del mar: aguanta hasta bajar en su casa (el bebé nacía en el agua)
    if (live) {
      const nest = w.get(mom, 'Brain').farrow, p = w.get(mom, 'Position');    // la chancha y la jabalina paren en su nido: si las agarró lejos, llegan
      if (nest && !preg.lab?.k && Math.hypot(nest.x + 0.5 - p.x, nest.y + 0.5 - p.y) > 2.2) {
        if (tick < preg.dueAt + 700) continue;
        nest.x = Math.floor(p.x); nest.y = Math.floor(p.y);                 // no llegó: es acá donde se quedan
      }
      laborTick(ctx, mom, preg, { count: () => litter(w, mom, sp, rng), bear: () => bornOne(ctx, stats, mom, preg), done: () => delivered(w, mom, preg, tick) });
      continue;
    }
    let n = litter(w, mom, sp, rng);
    if (sp.eggLayer && w.has(mom, 'Brain')) {                               // la serpiente: ya tiene los huevos; busca dónde esconderlos (ai/snakes.js: LayEggs)
      w.get(mom, 'Brain').toLay = { genes: Array.from({ length: n }, () => bear(w, mom, preg, sp, rng)), father: preg.fatherId ?? null };
      w.remove(mom, 'Pregnancy'); rest(w, mom, tick, 1);
      continue;
    }
    if (!w.has(mom, 'Livestock') && w.has(mom, 'Brain')) {                  // la gallina silvestre: los huevos están listos; los va a poner en un nido escondido (Brood)
      if (sp.clutch) n = sp.clutch[0] + Math.floor(rng() * (sp.clutch[1] - sp.clutch[0] + 1));
      w.get(mom, 'Brain').clutch = { genes: Array.from({ length: n }, () => bear(w, mom, preg, sp, rng)), father: preg.fatherId ?? null, at: tick };
      w.remove(mom, 'Pregnancy');
      continue;
    }
    for (let i = 0; i < n; i++) layEgg(w, mom, tick, true, bear(w, mom, preg, sp, rng), preg.fatherId, i);   // las aves ponen huevos fecundados en un nido
    w.remove(mom, 'Pregnancy'); rest(w, mom, tick, sp.gestationDays * sp.restAfterBirth);
  }
}
// Cuántas vienen.
function litter(w, mom, sp, rng) {
  let n = sp.litter[0] + Math.floor(rng() * (sp.litter[1] - sp.litter[0] + 1));
  if (rng() < sp.twinChance) n++;
  if (!w.has(mom, 'Person')) for (let k = n; k > 0; k--) if (lost(w.get(mom, 'Health'), k)) n--;   // madre con radiación: algunas no llegan a nacer
  return n;
}
// Nace una, con genes de ambos padres. Dónde queda y cómo sale lo decide world/birth.js.
function bornOne(ctx, stats, mom, preg) {
  const { w, rng, grid, tick } = ctx, id = w.get(mom, 'Species').id, p = w.get(mom, 'Position');
  const dadKind = preg.dadKind ?? id, kid = offspring(id, dadKind, w.get(mom, 'Genes'), preg.father), ksp = SPECIES[kid.id];   // de jabalí y cerdo nace un cerdolí
  const genes = bear(w, mom, preg, ksp, rng);
  if (kid.blood != null) genes.blood = kid.blood;
  if (kid.id !== id || kid.id !== dadKind) genes.color = ksp.colors[Math.floor(rng() * ksp.colors.length)];   // el pelaje de lo que es, no el de un solo padre
  const mix = kid.id === 'human' ? mixOf(w, mom, preg) : null;             // hijos de neandertal y persona (world/neander-ties.js)
  const baby = spawnAnimal(w, rng, kid.id, Math.floor(p.x), Math.floor(p.y), { ageFrac: 0, genes, mother: mom, ...(mix && { race: mix.race }) }); if (mix) keepMix(w, baby, mix);
  if (id !== 'human') teachYoung(w.get(mom, 'Brain'), w.get(baby, 'Brain'), tick);   // nace sabiendo lo que sabe la madre
  stressedMother(w, mom, baby);                                           // madre con estrés de días: cría más nerviosa
  w.get(baby, 'Family').father = preg.fatherId ?? null;
  if (dadKind !== id) { w.get(baby, 'Family').mix = [id, dadKind]; const E = (grid.eth ??= {}); if (kid.id === 'cerdoli') E.cruza = (E.cruza ?? 0) + 1; }
  if (w.has(mom, 'Livestock')) w.add(baby, 'Livestock', { milk: 0, led: false });   // nace en el corral
  const home = w.get(mom, 'Home');
  if (home) assignHome(w, { huts: [], storage: home.storage, id: home.village ?? 0 }, baby, home.hut);   // vive en la choza de su madre
  stats.births[kid.id] = (stats.births[kid.id] ?? 0) + 1;
  w.get(mom, 'Family').children++;
  if (w.has(preg.fatherId, 'Family')) w.get(preg.fatherId, 'Family').children++;
  return baby;
}
function delivered(w, mom, preg, tick) {
  const sp = SPECIES[w.get(mom, 'Species').id];
  w.get(mom, 'Needs').hunger = Math.max(0, w.get(mom, 'Needs').hunger - 0.2);
  w.remove(mom, 'Pregnancy');
  if (preg.lab.k) w.get(mom, 'Brain').fresh = tick;                       // recién parida: se queda con las suyas (ai/jobs/birth-jobs.js)
  rest(w, mom, tick, sp.gestationDays * sp.restAfterBirth);              // descanso tras el parto
}
