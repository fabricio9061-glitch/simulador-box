// Los que llegan nadando desde otra isla. Pasa de verdad: los ciervos, jabalíes, alces y elefantes cruzan brazos de mar nadando, y los ratones,
// culebras y otros chicos viajan agarrados a ramas y matas que se lleva una crecida (así se poblaron muchas islas: en.wikipedia.org/wiki/Rafting_event).
// No repone cantidades: solo llega alguien cuando a una especie que ya vivió acá le falta el macho o la hembra, y los que quedan nunca más
// podrían criar. Es lo mismo que ya hacían los topos, erizos, loros o pulpos, para los animales grandes. Llega cansado y con hambre, y de ahí
// en más se arregla solo: camina hasta su bioma (world/habitat.js) y lo pueden cazar como a cualquiera.
import { TICKS_PER_DAY } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { spawnAnimal } from '../entities/spawn.js';
import { coastOf } from './critters.js?v=870';
import { isleAt } from './ice-isle.js';
import { kin } from '../ai/herd.js';

const DAY = TICKS_PER_DAY, WAIT = 4 * DAY;                                 // con cuántos días de ausencia, y cada cuánto prueba otro
const HOUSE = new Set(['human', 'dog', 'cat', 'cerdoli', 'unicorn']);                // no son de la isla, o salen de un cruce

// Un lugar del mar pegado a la costa, si se puede cerca de los que quedan (huele a los suyos en el viento).
function landing(grid, rng, near) {
  const sea = (grid.lakes ?? []).find(l => l.sea), T = sea ? coastOf(grid, sea).tiles : []; let best = null, bd = Infinity;
  for (let k = 0; k < 30 && T.length; k++) {
    const i = T[Math.floor(rng() * T.length)], x = i % grid.w, y = (i / grid.w) | 0;
    if (!grid.lakeWet[i] || isleAt(grid, x, y)) continue;
    let ice = false, land = false;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { if (isleAt(grid, x + dx, y + dy)) ice = true; else if (grid.inside(x + dx, y + dy) && grid.terrainPassable(x + dx, y + dy) && !grid.lakeWet[(y + dy) * grid.w + x + dx]) land = true; }
    if (ice || !land) continue;
    const d = near ? Math.hypot(near.x - x, near.y - y) : rng(); if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}
// Una vez por día. Devuelve la noticia, si llegó alguien.
export function castawayDay(w, grid, rng, tick) {
  const cs = grid.critterState; if (!cs || grid.lifeless) return null;
  const C = (cs.castaways ??= {}), now = {};
  for (const e of w.query('Species', 'Sex', 'Health', 'Position')) {
    if (w.has(e, 'Livestock') || w.has(e, 'Carcass')) continue;
    const id = w.get(e, 'Species').id; if (HOUSE.has(id) || !SPECIES[id] || SPECIES[id].legend || SPECIES[id].mutant) continue;   // Pie Grande y los mutantes no crían: no les falta pareja
    const s = w.get(e, 'Sex').sex; (now[id] ??= {})[s] = e; ((now[id].all ??= { M: [], F: [] })[s]).push(e);
  }
  // Hay macho y hembra, pero son todos hermanos, o padres e hijos: entre ellos no crían, así que falta uno de otra sangre.
  for (const id in now) { const n = now[id]; if (n.M != null && n.F != null && n.all.M.length * n.all.F.length < 40 && n.all.M.every(m => n.all.F.every(f => kin(w, m, f)))) n[n.all.M.length <= n.all.F.length ? 'M' : 'F'] = null; }
  for (const id in now) if (now[id].M != null && now[id].F != null) C[id] = 0;   // hay de los dos: 0. Si no, desde cuándo falta
  let news = null;
  for (const id in C) {
    if (SPECIES[id]?.legend || SPECIES[id]?.mutant) { delete C[id]; continue; }
    const n = now[id] ?? {}; if (n.M != null && n.F != null) continue;
    if (!C[id]) { C[id] = tick; continue; }
    if (tick - C[id] < WAIT || news) continue;
    const left = n.M ?? n.F, come = left == null ? ['M', 'F'] : [n.M == null ? 'M' : 'F'], at = landing(grid, rng, left != null ? w.get(left, 'Position') : null);
    if (!at) continue;
    C[id] = tick; const sp = SPECIES[id];
    for (const sex of come) {
      const e = spawnAnimal(w, rng, id, at[0], at[1], { sex, ageFrac: Math.min(0.5, sp.adultDays / sp.maxAgeDays * (1.1 + rng() * 0.5)) });
      Object.assign(w.get(e, 'Needs'), { hunger: 0.5, energy: 0.4 }); w.get(e, 'Mover').swim = 2;
    }
    const nm = s => sp.names?.[s] ?? sp.name; (grid.eth ??= {})[`llegaNadando_${id}`] = (grid.eth[`llegaNadando_${id}`] ?? 0) + come.length;
    news = come.length > 1 ? `Llegó una pareja nadando desde otra isla: ${nm('M')} y ${nm('F')}` : `Llegó nadando desde otra isla: ${nm(come[0])}. Acá quedaban solos y sin pareja`;
  }
  return news;
}
